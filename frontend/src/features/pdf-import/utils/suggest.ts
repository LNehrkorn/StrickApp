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

// Überschriften sind größer als der Fließtext, kurz und kein Satz.
const isHeading = (line: Line, body: number) =>
  line.size >= body * 1.15 &&
  line.text.length <= 60 &&
  /\p{L}/u.test(line.text) &&
  !/[.:!?,;]$/.test(line.text)

const small = new Set(['und', 'oder', 'mit', 'der', 'die', 'das', 'für', 'von', 'zum', 'zur', 'im', 'am'])
// Nur GROSS geschriebene Überschriften werden umgewandelt („WASCHEN UND FILZEN“ → „Waschen und Filzen“).
export const titleCase = (text: string) =>
  text !== text.toUpperCase()
    ? text
    : text
        .toLowerCase()
        .replace(/[\p{L}]+/gu, (w, i) => (i > 0 && small.has(w) ? w : w[0].toUpperCase() + w.slice(1)))

// Projektname: die größte Zeile der ersten Seite (ein klein geschriebenes Logo zählt nicht).
export function guessTitle(lines: Line[]) {
  const first = lines.filter((l) => l.page === 1 && /\p{Lu}/u.test(l.text))
  const top = first.sort((a, b) => b.size - a.size)[0]?.text
  return top ? titleCase(top).slice(0, 120) : ''
}

// Reihen und Runden, deutsch und englisch: „Reihe 1 (Hin-R):“, „R 2:“, „Runde 1:“, „Rnds 2-3:“, „Row 4 (RS):“.
const rowWord = String.raw`(?:Reihen?|Runden?|R|Rnds?|Rows?|Rounds?)`
const range = String.raw`(\d+)(?:\s*(?:-|–|und|and|bis|to)\s*(\d+))?`
const rowStart = new RegExp(String.raw`^${rowWord}\s*${range}\s*(?:\([^)]*\))?\s*:`, 'i')
const rowRef = new RegExp(String.raw`\b${rowWord}\s*${range}`, 'i')
const isRow = (text: string) => rowStart.test(text)
const countOf = (m: RegExpMatchArray) => Number(m[2] ?? m[1]) - Number(m[1]) + 1
const rowsIn = (rows: string[]) =>
  rows.reduce((n, r) => n + countOf(r.match(rowStart) as RegExpMatchArray), 0)

const sentences = (text: string) =>
  text.split(
    /(?<!\b(?:z\.\s?B|ca|bzw|inkl|ggf|evtl|d\.\s?h|bspw|usw|approx|e\.g|i\.e|etc|\d+)\.)(?<=[.!?])\s+(?=[\p{Lu}])/u,
  )

// Kontrollpunkte: „Es sollten nun 28 M auf der Nadel liegen“, „You should now have 63 sts“.
const isCheck = (s: string) =>
  (/\b(nun|jetzt|insgesamt)\b/i.test(s) &&
    /\b(sollte|solltest|sollten|hast|haben|sind|liegen|verbleiben)\b/.test(s) &&
    /\b(Maschen|M|Reihen|Runden)\b/.test(s)) ||
  (/\b(should (now )?have|you (now )?have|now have|remain|there are now)\b/i.test(s) &&
    /\b(sts|stitches|rows|rounds|rnds)\b/i.test(s))

const numberWords = ['ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn']
const englishWords = ['once', 'twice', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const toNumber = (w: string) =>
  Number(w) || Math.max(numberWords.indexOf(w.toLowerCase()), englishWords.indexOf(w.toLowerCase())) + 1
const timesWord = new RegExp(
  String.raw`\b(?:(\d+|${[...numberWords, ...englishWords].join('|')})\s*(?:more\s+)?(?:Mal|mal|x|×|times)\b|(twice|once))`,
  'i',
)

// „Stricke Reihe 1-4 insgesamt 3 Mal“ → 12 Reihen; „noch 3 Mal“ / „3 more times“ zählt die erste Runde mit.
function repeatRows(s: string) {
  const times = s.match(timesWord)
  const rows = s.match(rowRef)
  if (!times || !rows) return
  const more = /\b(noch|more)\b/i.test(s) ? 1 : 0
  return countOf(rows) * (toNumber(times[1] ?? times[2]) + more)
}

// „Stricke 12 Reihen glatt rechts“, „Knit 30 rounds“ → 12 bzw. 30.
const explicitRows = (s: string) =>
  Number(
    s.match(
      /^(?:Stricke|Strick|Arbeite|Work|Knit|Purl|Continue)\b[^.]*?\b(\d+)\s+(?:Reihen|Runden|rows|rounds|rnds)\b/i,
    )?.[1],
  ) || undefined

const todo = (text: string, note = '', rows?: number): Todo => ({
  id: newId(),
  text: text.slice(0, 500),
  note: note.slice(0, 2000),
  done: false,
  ...(rows && {
    counter: {
      value: 0,
      step: 1,
      unit: /\b(Runden?|Rnds?|rounds?)\b/i.test(`${text} ${note}`) ? 'Runden' : 'Reihen',
      target: rows,
      countsRows: true,
    },
  }),
})

type Block = { kind: 'heading' | 'section' | 'text'; text: string; size: number }

// Fasst Zeilen zu Absätzen zusammen: neuer Absatz nach Leerzeile, Spaltensprung oder bei „Reihe N (…)“.
function blocks(lines: Line[], body: number): Block[] {
  const out: Block[] = []
  let prev: Line | undefined
  for (const line of lines) {
    const kind = line.section
      ? 'section'
      : isHeading(line, body)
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
    const text = (intro ?? 'Reihen stricken').replace(/(\s+(wie folgt|as follows))?:$/i, '')
    todos.push(todo(text, rows.join('\n'), (intro ? explicitRows(intro) : undefined) ?? rowsIn(rows)))
    rows = []
    intro = undefined
  }
  for (const paragraph of paragraphs) {
    const text = paragraph.replace(/\s*\n\s*/g, ' ')
    if (!text) continue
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
type Part = { title: string; texts: string[] }

// Was vor und nach zwei Spalten steht, gilt für beide: die Einleitung („… wie folgt:“)
// und die Wiederholung danach („Stricke Reihe 1-4 zwei Mal“).
function shareWithColumns(parts: Part[]) {
  parts.forEach((left, i) => {
    const [right, after] = [parts[i + 1], parts[i + 2]]
    const before = parts[i - 1]
    if (!left.title || !right?.title || after?.title !== '' || !before) return
    const last = before.texts.at(-1)?.replace(/\s*\n\s*/g, ' ')
    const intro = last && sentences(last).at(-1)
    if (last && intro?.endsWith(':')) {
      before.texts[before.texts.length - 1] = last.slice(0, -intro.length).trim()
      left.texts.unshift(intro)
      right.texts.unshift(intro)
    }
    const first = after.texts[0]?.replace(/\s*\n\s*/g, ' ')
    const repeat = first && sentences(first)[0]
    if (repeat && repeatRows(repeat)) {
      after.texts[0] = first.slice(repeat.length).trim()
      left.texts.push(repeat)
      right.texts.push(repeat)
    }
  })
}

export function suggest(all: Line[], size?: Size): DraftChapter[] {
  const body = bodySize(all)
  // Titel auf Seite 1 sind keine Kapitel: alles, was größer ist als die Überschriften dahinter
  // (bei einer einseitigen Anleitung die größte Zeile).
  const later = all.filter((l) => l.page > 1 && isHeading(l, body)).map((l) => l.size)
  const cut = later.length ? Math.max(...later) + 1 : Math.max(...all.map((l) => l.size))
  const lines = all.filter((l) => l.page > 1 || l.size < cut)
  const resolve = (t: string) => (size ? resolveSizes(t, size.count, size.index) : t)
  const headingSizes = [...new Set(lines.filter((l) => isHeading(l, body)).map((l) => l.size))]
  const partSize = headingSizes.length > 1 ? Math.max(...headingSizes) : Number.POSITIVE_INFINITY
  // Gibt es einen Teil „Anleitung“, sind nur dessen Kapitel vorausgewählt.
  const instructions = /^(strick)?(anleitung|instructions|pattern|directions)$/i
  const hasInstructions = lines.some(
    (l) => l.size === partSize && isHeading(l, body) && instructions.test(l.text),
  )

  const chapters: (DraftChapter & { parts: Part[] })[] = []
  let inInstructions = !hasInstructions
  for (const block of blocks(lines, body)) {
    if (block.kind === 'heading') {
      const isPart = block.size === partSize
      if (isPart) inInstructions = !hasInstructions || instructions.test(block.text)
      chapters.push({
        id: newId(),
        title: titleCase(block.text).slice(0, 120),
        rows: 0,
        sections: [],
        selected: inInstructions && (!isPart || !hasInstructions),
        text: '',
        parts: [{ title: '', texts: [] }],
      })
      continue
    }
    const chapter = chapters.at(-1)
    if (!chapter) continue
    if (block.kind === 'section') chapter.parts.push({ title: block.text, texts: [] })
    else chapter.parts.at(-1)?.texts.push(resolve(block.text))
  }

  for (const c of chapters) shareWithColumns(c.parts)
  return chapters.map(({ parts, ...chapter }) => ({
    ...chapter,
    text: parts.flatMap(({ title, texts }) => (title ? [title, ...texts] : texts)).join('\n\n'),
    sections: parts
      .map(({ title, texts }) => ({ id: newId(), title: title.slice(0, 120), todos: todosOf(texts) }))
      .filter((s, i) => s.todos.length || i === 0),
  }))
}
