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

// Die Schrift des Fließtexts je Seite (pdf.js benennt Schriften pro Seite eigen).
function bodyFonts(lines: Line[], body: number) {
  const fonts = new Map<number, string | undefined>()
  for (const page of new Set(lines.map((l) => l.page))) {
    const weight = new Map<string | undefined, number>()
    for (const l of lines)
      if (l.page === page && l.size === body) weight.set(l.font, (weight.get(l.font) ?? 0) + l.text.length)
    fonts.set(page, [...weight].sort((a, b) => b[1] - a[1])[0]?.[0])
  }
  return fonts
}

// Überschriften sind kurz und kein Satz, und entweder größer als der Fließtext oder eine einzelne Zeile
// in eigener Schrift (fett), z. B. „Rückseite“ im Fließtextgrad. Ganze Absätze in anderer Schrift
// (Canva), Begriffe („Rück-R - Rückreihe“), Angaben („Garn: …“) und Bildbeschriftungen („A B“) zählen nicht;
// zwei fette Zeilen übereinander („START“, „Rücken“) schon.
function headingsOf(lines: Line[], body: number) {
  const fonts = bodyFonts(lines, body)
  const pitch = pitches(lines)
  const close = (a?: Line, b?: Line) =>
    !!a && !!b && a.page === b.page && a.font === b.font && Math.abs(a.y - b.y) <= pitch(b.size)
  const alone = (i: number) =>
    !(close(lines[i - 1], lines[i]) && close(lines[i - 2], lines[i - 1])) &&
    !(close(lines[i + 1], lines[i]) && close(lines[i + 2], lines[i + 1])) &&
    !(close(lines[i - 1], lines[i]) && close(lines[i + 1], lines[i]))
  const bold = (l: Line, i: number) =>
    l.size >= body &&
    l.font !== fonts.get(l.page) &&
    l.text.length <= 50 &&
    /^\p{Lu}/u.test(l.text) &&
    /\p{L}{3}/u.test(l.text) &&
    !/[:=[\]]|\s-\s/.test(l.text) &&
    !isRow(l.text) &&
    alone(i)
  return new Set(
    lines.filter(
      (l, i) =>
        l.text.length <= 60 &&
        /\p{L}/u.test(l.text) &&
        !/[.:!?,;]$/.test(l.text) &&
        (l.size >= body * 1.15 || bold(l, i)),
    ),
  )
}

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
// Auch mit Zahl vorne: „1. Reihe (Rück-R):“, „1. R (Hin-R):“, „2. Rd:“, „1.-4. Runde:“.
const rowWord = '(?:Reihen?|Runden?|Rde?n?|R|Rnds?|Rows?|Rounds?)'
const range = String.raw`(\d+)(?:\s*(?:-|–|und|and|bis|to)\s*(\d+))?`
const dotRange = String.raw`(\d+)\.(?:\s*(?:-|–|und|and|bis)\s*(\d+)\.)?`
const rowStart = new RegExp(
  String.raw`^(?:${rowWord}\s*${range}|${dotRange}\s*${rowWord})\s*(?:\([^)]*\))?\s*:`,
  'i',
)
const times = String.raw`(?:Mal|mal|x|×|times)\b`
// „Reihe 1-4“ (aber nicht „Reihen 7 Mal“), „die 5. und 6. Reihe“, „diese 2 Reihen“.
const rowRef = new RegExp(
  String.raw`\b${rowWord}\s*${range}(?!\d|\s*${times})|${dotRange}\s*${rowWord}\b`,
  'i',
)
const rowCount = /\b(\d+)\s+(?:Reihen?|Runden?|Rd|Rdn|rows?|rounds?|rnds?)\b/i
const isRow = (text: string) => rowStart.test(text)
const countOf = (m: RegExpMatchArray) => {
  const from = Number(m[1] ?? m[3])
  return Number(m[2] ?? m[4] ?? from) - from + 1
}
const inRounds = (text: string) => /\b(Runden?|Rde?n?|Rnds?|rounds?)\b/i.test(text)
// Name für Reihen ohne Einleitung: „Reihen 1–6“, „Runde 1“.
function rowsName(rows: string[]) {
  const [first, last] = [rows[0], rows.at(-1) ?? ''].map((r) => r.match(rowStart) as RegExpMatchArray)
  const from = Number(first[1] ?? first[3])
  const to = Number(last[2] ?? last[4] ?? last[1] ?? last[3])
  const [one, many] = inRounds(rows[0]) ? ['Runde', 'Runden'] : ['Reihe', 'Reihen']
  return from === to ? `${one} ${from}` : `${many} ${from}–${to}`
}
const rowsIn = (rows: string[]) =>
  rows.reduce((n, r) => n + countOf(r.match(rowStart) as RegExpMatchArray), 0)

// „li. Nadel“ und „Gr. M“ beenden keinen Satz.
const sentences = (text: string) =>
  text.split(
    /(?<!\b(?:z\.\s?B|ca|bzw|inkl|ggf|evtl|d\.\s?h|bspw|usw|approx|e\.g|i\.e|etc|Nr|Gr|vgl|Abb|restl|\d+)\.)(?<=[.!?])\s+(?=[\p{Lu}])(?!(?<=\b(?:li|re)\.\s+)(?:Nadel|Seite|Hand))/u,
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
// „noch 3 Mal“, „weitere 3 Mal“, „3 more times“ zählen die erste Runde mit (Gruppe 1 bzw. 3).
const timesWord = new RegExp(
  String.raw`\b(?:(?:(noch|weitere)\s+)?(\d+|${[...numberWords, ...englishWords].join('|')})\s*(more\s+)?(?:Mal|mal|x|×|times)\b|(twice|once))`,
  'i',
)

// „Stricke Reihe 1-4 insgesamt 3 Mal“ → 12 Reihen; „Stricke diese 2 Reihen 7 Mal“ → 14;
// „noch 3 Mal“ / „3 more times“ zählt die erste Runde mit;
// „Stricke diese 6 Reihen und danach die 5. und 6. Reihe weitere 3 Mal“ → 6 + 2 × 3.
function repeatRows(s: string) {
  const n = s.match(timesWord)
  if (!n) return
  const count = toNumber(n[2] ?? n[4])
  const ref = s.match(rowRef)
  const total = s.match(rowCount)
  if (ref && total) return Number(total[1]) + countOf(ref) * count
  const rows = ref ? countOf(ref) : Number(total?.[1])
  if (!rows) return
  return rows * (count + (n[1] || n[3] ? 1 : 0))
}

// „Stricke 12 Reihen glatt rechts“, „Knit 30 rounds“, „Stricke 2 Reihen 3 Mal“ → 12, 30, 6.
const explicitRows = (s: string) =>
  /^(?:Stricke|Strick|Arbeite|Work|Knit|Purl|Continue)\b/i.test(s) && rowCount.test(s)
    ? repeatRows(s) || Number(s.match(rowCount)?.[1])
    : undefined

const todo = (text: string, note = '', rows?: number): Todo => ({
  id: newId(),
  text: text.slice(0, 500),
  note: note.slice(0, 2000),
  done: false,
  ...(rows && {
    counter: {
      value: 0,
      step: 1,
      unit: inRounds(`${text} ${note}`) ? 'Runden' : 'Reihen',
      target: rows,
      countsRows: true,
    },
  }),
})

type Block = { kind: 'heading' | 'section' | 'text'; text: string; size: number; x: number }

// Größter Abstand innerhalb eines Absatzes je Schriftgröße: etwas mehr als der engste Zeilenabstand.
function pitches(lines: Line[]) {
  const pitch = new Map<number, number>()
  lines.forEach((line, i) => {
    const prev = lines[i - 1]
    const gap = prev?.page === line.page ? prev.y - line.y : 0
    if (gap >= line.size) pitch.set(line.size, Math.min(gap, pitch.get(line.size) ?? gap))
  })
  return (size: number) => Math.min((pitch.get(size) ?? 1.6 * size) * 1.3, 2.2 * size)
}

// Fasst Zeilen zu Absätzen zusammen: neuer Absatz nach Leerzeile, Spaltensprung oder bei „Reihe N (…)“.
function blocks(lines: Line[], body: number, heads: Set<Line>): Block[] {
  const out: Block[] = []
  const pitch = pitches(lines)
  let prev: Line | undefined
  for (const line of lines) {
    const kind = line.section
      ? 'section'
      : heads.has(line)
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
      prev.y - line.y <= pitch(line.size) &&
      !isRow(line.text) &&
      // Nach einer abgeschlossenen Reihe beginnt ohne Einrückung ein neuer Absatz („Stricke diese 2 Reihen …“).
      !(isRow(last.text) && /[.!?]$/.test(prev.text) && line.x <= last.x + 2)
    if (joins) last.text += `\n${line.text}`
    else out.push({ kind, text: line.text, size: line.size, x: line.x })
    prev = line
  }
  return out
}

// Ein Satz, der mit einer Anweisung beginnt, ist ein eigener Schritt; andere Sätze ergänzen den vorigen als Notiz.
const doNow =
  /^(Stricke|Schlage|Nimm|Nehme|Kette|Hebe|Lege|Trenne|Schneide|Wiederhole|Arbeite|Platziere|Markiere|Vernähe|Wende|Fahre|Knit|Purl|Cast|Work|Repeat|Bind|Pick|Place|Turn|Join|Continue)\b/

// „Stricke folgendermaßen:“ sagt nichts; „Stricke nun folgendermaßen Zunahmen …:“ schon.
function said(intro?: string) {
  const text = intro?.replace(/\s*\b(folgendermaßen|wie folgt|as follows)\b|:$/gi, '').trim()
  return text?.includes(' ') ? text : undefined
}

// Macht aus Absätzen ToDos: Reihenanweisungen werden Zähler, „Es sollten nun …“ wird ein Kontrollpunkt.
function todosOf(paragraphs: string[]) {
  const todos: Todo[] = []
  let rows: string[] = []
  let intro: string | undefined
  let current: Todo | undefined
  const flushRows = () => {
    if (!rows.length) return
    const text = said(intro) ?? rowsName(rows)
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
    // „Stricke folgendermaßen: Schlage 92 M an.“ → „Schlage 92 M an.“
    for (const s of sentences(text).map((s) =>
      s.replace(/^(Stricke|Arbeite|Work|Knit)\s+(folgendermaßen|wie folgt|as follows):\s+(?=\S)/i, ''),
    )) {
      const repeated = pending.length ? repeatRows(s) : undefined
      if (repeated) {
        todos.push(todo(s, [said(intro), ...pending].filter(Boolean).join('\n'), repeated))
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
      } else if (current && !doNow.test(s)) {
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
export type Part = { title: string; texts: string[] }
// Kapitel, wie sie in der PDF stehen, noch ohne gewählte Größe; daraus werden ToDos, sobald die Größe feststeht.
export type Skeleton = { title: string; selected: boolean; parts: Part[] }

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

// Kapitel mit Infos statt Strickschritten sind nicht vorausgewählt.
const info =
  /^(über|about|größe|sizes?\b|sizing|material|maschenprobe|gauge|tension|abkürzung|abbreviation|begriff|glossar|workflow|ablauf|aufbau|überblick|overview|konstruktion|construction|tutorial|video|farbe|colou?r|notes?\b|hinweis|anmerkung|tipps?\b|technik|technique|zubehör|notions|nadel|needle|garn\b|yarn|maße|measurement|finished|schnitt|schematic|copyright|kontakt|contact|impressum|danke|thank|happy|legende|legend|symbol|inhalt|contents|vorwort|einleitung|introduction)/i

// Ein Kapitel zum Stricken enthält eine Arbeitsanweisung oder Maschenzahl (nicht nur Garnfarben o. Ä.).
const knits =
  /strick|schlag|nimm|nehm|kett|wiederhol|arbeit|hebe|näh|spann|häkel|knit|purl|cast on|bind off|work|repeat|pick up|sew|weave|block|\b[kp]\d+\b|\d+\s*(M|Maschen|sts|stitches)\b/i

export const suggest = (all: Line[], size?: Size) => finish(skeleton(all), size)

export function skeleton(all: Line[]): Skeleton[] {
  const body = bodySize(all)
  const heads = headingsOf(all, body)
  const isHeading = (l: Line) => heads.has(l)
  // Titel auf Seite 1 sind keine Kapitel: alles, was größer ist als die Überschriften dahinter
  // (bei einer einseitigen Anleitung die größte Zeile).
  const later = all
    .filter((l) => l.page > 1 && isHeading(l) && titleCase(l.text) !== guessTitle(all))
    .map((l) => l.size)
  const biggest = Math.max(...all.map((l) => l.size))
  const cut = later.length ? Math.max(...later) + 1 : biggest > body ? biggest : Number.POSITIVE_INFINITY
  // Der Titel steht oft auch auf der letzten Seite; er ist nirgends eine Überschrift.
  const title = guessTitle(all).toLowerCase()
  const lines = all.filter((l) => (l.page > 1 || l.size < cut) && titleCase(l.text).toLowerCase() !== title)
  const headingSizes = [...new Set(lines.filter((l) => isHeading(l)).map((l) => l.size))]
  const partSize = headingSizes.length > 1 ? Math.max(...headingSizes) : Number.POSITIVE_INFINITY
  // Gibt es einen Teil „Anleitung“, sind nur dessen Kapitel vorausgewählt.
  const instructions = /^(strick)?(anleitung|instructions|pattern|directions)$/i
  const hasInstructions = lines.some((l) => l.size === partSize && isHeading(l) && instructions.test(l.text))

  const chapters: Skeleton[] = []
  let inInstructions = !hasInstructions
  const list = blocks(lines, body, heads)
  // Ganz ohne Überschriften ginge sonst alles verloren; dann ist alles ein Kapitel.
  if (!list.some((b) => b.kind === 'heading'))
    list.unshift({ kind: 'heading', text: 'Anleitung', size: 0, x: 0 })
  for (const block of list) {
    if (block.kind === 'heading') {
      const isPart = block.size === partSize
      if (isPart) inInstructions = !hasInstructions || instructions.test(block.text)
      chapters.push({
        title: titleCase(block.text).slice(0, 120),
        selected: inInstructions && (!isPart || !hasInstructions) && !info.test(block.text),
        parts: [{ title: '', texts: [] }],
      })
      continue
    }
    const chapter = chapters.at(-1)
    if (!chapter) continue
    if (block.kind === 'section') chapter.parts.push({ title: block.text, texts: [] })
    else chapter.parts.at(-1)?.texts.push(block.text)
  }

  for (const c of chapters) shareWithColumns(c.parts)
  return chapters
}

// Setzt die gewählte Größe ein und macht aus den Absätzen ToDos.
export function finish(chapters: Skeleton[], size?: Size): DraftChapter[] {
  const resolve = (t: string) => (size ? resolveSizes(t, size.count, size.index) : t)
  // Eine Überschrift ohne Text darunter („START“ vor „Rückseite“) ist kein Kapitel.
  return chapters
    .filter((c) => c.parts.some((p) => p.texts.length))
    .map(({ title, selected, parts }) => {
      const resolved = parts.map((p) => ({ title: p.title, texts: p.texts.map(resolve) }))
      return {
        id: newId(),
        title,
        rows: 0,
        selected: selected && resolved.some((p) => p.texts.some((t) => knits.test(t))),
        text: resolved.flatMap((p) => (p.title ? [p.title, ...p.texts] : p.texts)).join('\n\n'),
        sections: resolved
          .map((p) => ({ id: newId(), title: p.title.slice(0, 120), todos: todosOf(p.texts) }))
          .filter((sec, i) => sec.todos.length || i === 0),
      }
    })
}
