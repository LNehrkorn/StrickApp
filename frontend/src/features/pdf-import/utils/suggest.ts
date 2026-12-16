import type { Chapter, Todo } from '@strickapp/shared/project'
import { newId } from '@/lib/db'
import type { Line } from './lines'
import { resolveSizes } from './sizes'

// `text` ist der Anleitungstext des Kapitels, aus dem man selbst ToDos markieren kann.
export type DraftChapter = Chapter & { selected: boolean; text: string }
export type Size = { count: number; index: number }

// Die häufigste Schriftgröße ist der Fließtext; kleinere Schrift sind Bildbeschriftungen und Tipps am Rand.
export function bodySize(lines: Line[]) {
  const weight = new Map<number, number>()
  for (const l of lines) weight.set(l.size, (weight.get(l.size) ?? 0) + l.text.length)
  return [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
}

const isHeading = (line: Line, body: number) =>
  line.size >= body * 1.2 && /\p{Lu}/u.test(line.text) && line.text === line.text.toUpperCase()

const small = new Set(['und', 'oder', 'mit', 'der', 'die', 'das', 'für', 'von', 'zum', 'zur', 'im', 'am'])
export const titleCase = (text: string) =>
  text
    .toLowerCase()
    .replace(/[\p{L}]+/gu, (w, i) => (i > 0 && small.has(w) ? w : w[0].toUpperCase() + w.slice(1)))

// Projektname: die größte Zeile der ersten Seite mit mindestens zwei Wörtern.
export function guessTitle(lines: Line[]) {
  const first = lines.filter((l) => l.page === 1 && l.text.includes(' '))
  const top = first.sort((a, b) => b.size - a.size)[0]?.text
  return top ? titleCase(top).slice(0, 120) : ''
}

const isRow = (text: string) => /^Reihen?\s+\d+\s*\(/.test(text)
const sentences = (text: string) =>
  text.split(/(?<!\b(?:z\.\s?B|ca|bzw|inkl|ggf|evtl|d\.\s?h|bspw|usw|\d+)\.)(?<=[.!?])\s+(?=[\p{Lu}])/u)

const isCheck = (s: string) =>
  /\b(nun|jetzt|insgesamt)\b/i.test(s) &&
  /\b(sollte|solltest|sollten|hast|haben|sind|liegen)\b/.test(s) &&
  /\b(Maschen|M|Reihen)\b/.test(s)

const numberWords = ['ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn']
const toNumber = (w: string) => Number(w) || numberWords.indexOf(w.toLowerCase()) + 1

// „Stricke Reihe 1-4 insgesamt 3 Mal“ → 12 Reihen.
function repeatRows(s: string) {
  const times = s.match(new RegExp(String.raw`\b(\d+|${numberWords.join('|')})\s+Mal\b`, 'i'))
  const rows = s.match(/Reihen?\s+(\d+)(?:\s*(?:-|–|bis|und)\s*(\d+))?/)
  if (!times || !rows) return
  return (Number(rows[2] ?? rows[1]) - Number(rows[1]) + 1) * toNumber(times[1])
}

// „Stricke 12 Reihen glatt rechts“ → 12 Reihen.
const explicitRows = (s: string) => Number(s.match(/^Stricke\s+(\d+)\s+Reihen\b/)?.[1]) || undefined

const todo = (text: string, note = '', rows?: number): Todo => ({
  id: newId(),
  text: text.slice(0, 500),
  note: note.slice(0, 2000),
  done: false,
  ...(rows && { counter: { value: 0, step: 1, unit: 'Reihen', target: rows, countsRows: true } }),
})

type Block = { kind: 'heading' | 'section' | 'text'; text: string; size: number }

// Fasst Zeilen zu Absätzen zusammen: neuer Absatz nach Leerzeile, Spaltensprung oder bei „Reihe N (…)“.
function blocks(lines: Line[], body: number): Block[] {
  const out: Block[] = []
  let prev: Line | undefined
  for (const line of lines) {
    const kind = isHeading(line, body)
      ? 'heading'
      : line.size > body && line.text.length <= 40 && !/[.:!?]$/.test(line.text)
        ? 'section'
        : 'text'
    const last = out.at(-1)
    const joins =
      kind === 'text' &&
      last?.kind === 'text' &&
      prev &&
      prev.page === line.page &&
      prev.y > line.y &&
      prev.y - line.y <= 1.6 * line.size &&
      !isRow(line.text)
    if (joins) last.text += `\n${line.text}`
    else out.push({ kind, text: line.text, size: line.size })
    prev = line
  }
  return out
}

// Macht aus Absätzen ToDos: Reihenanweisungen werden Zähler, „Es sollten nun …“ wird ein Kontrollpunkt.
function todosOf(paragraphs: string[]) {
  const todos: Todo[] = []
  let rows: string[] = []
  let intro: string | undefined
  let current: Todo | undefined
  const flushRows = () => {
    if (!rows.length) return
    const text = (intro ?? 'Reihen stricken').replace(/(\s+wie folgt)?:$/, '')
    todos.push(todo(text, rows.join('\n'), (intro ? explicitRows(intro) : undefined) ?? rows.length))
    rows = []
    intro = undefined
  }
  for (const paragraph of paragraphs) {
    const text = paragraph.replace(/\s*\n\s*/g, ' ')
    if (isRow(text)) {
      rows.push(text)
      continue
    }
    const pending = rows
    current = undefined
    for (const s of sentences(text)) {
      const repeated = pending.length ? repeatRows(s) : undefined
      if (repeated) {
        todos.push(todo(s, [intro?.replace(/:$/, ''), ...pending].filter(Boolean).join('\n'), repeated))
        rows = []
        intro = undefined
        current = undefined
      } else if (isCheck(s)) {
        flushRows()
        todos.push(todo(`Kontrolle: ${s}`))
        current = undefined
      } else if (s.endsWith(':')) {
        flushRows()
        intro = s
      } else if (explicitRows(s)) {
        flushRows()
        todos.push(todo(s, '', explicitRows(s)))
      } else if (current) {
        flushRows()
        current.note = `${current.note} ${s}`.trim().slice(0, 2000)
      } else {
        flushRows()
        current = todo(s)
        todos.push(current)
      }
    }
  }
  flushRows()
  return todos
}

// Ohne Bildbeschriftungen, Randtipps (kleinere Schrift) und Seitenzahlen.
export function textLines(lines: Line[]) {
  const body = bodySize(lines)
  return lines.filter((l) => l.size >= body && !/^\d+$/.test(l.text))
}

// Erwartet `textLines`, schon auf die gewählten Spalten reduziert.
export function suggest(lines: Line[], size?: Size): DraftChapter[] {
  const body = bodySize(lines)
  const resolve = (t: string) => (size ? resolveSizes(t, size.count, size.index) : t)
  const headingSizes = [...new Set(lines.filter((l) => l.page > 1 && isHeading(l, body)).map((l) => l.size))]
  const partSize = headingSizes.length > 1 ? Math.max(...headingSizes) : Number.POSITIVE_INFINITY
  // Gibt es einen Teil „Anleitung“, sind nur dessen Kapitel vorausgewählt.
  const hasInstructions = lines.some((l) => l.size === partSize && /anleitung/i.test(l.text) && l.page > 1)

  const chapters: (DraftChapter & { paragraphs: Map<string, string[]> })[] = []
  let inInstructions = !hasInstructions
  let section = ''
  for (const block of blocks(
    lines.filter((l) => l.page > 1),
    body,
  )) {
    if (block.kind === 'heading') {
      const isPart = block.size === partSize
      if (isPart) inInstructions = !hasInstructions || /anleitung/i.test(block.text)
      section = ''
      chapters.push({
        id: newId(),
        title: titleCase(block.text).slice(0, 120),
        rows: 0,
        sections: [],
        selected: inInstructions && (!isPart || !hasInstructions),
        text: '',
        paragraphs: new Map([['', []]]),
      })
      continue
    }
    const chapter = chapters.at(-1)
    if (!chapter) continue
    if (block.kind === 'section') {
      section = block.text
      chapter.paragraphs.set(section, [])
    } else chapter.paragraphs.get(section)?.push(resolve(block.text))
  }

  return chapters.map(({ paragraphs, ...chapter }) => ({
    ...chapter,
    text: [...paragraphs].flatMap(([title, texts]) => (title ? [title, ...texts] : texts)).join('\n\n'),
    sections: [...paragraphs]
      .map(([title, texts]) => ({ id: newId(), title: title.slice(0, 120), todos: todosOf(texts) }))
      .filter((s) => s.todos.length || !s.title),
  }))
}
