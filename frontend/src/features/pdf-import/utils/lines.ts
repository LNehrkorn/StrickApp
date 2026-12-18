// Ein Textstück, wie pdf.js es liefert (nur die Felder, die wir brauchen).
export type Item = {
  str: string
  transform: number[]
  width: number
  height: number
  hasEOL: boolean
  fontName?: string
}

// Eine Textzeile der PDF mit Position (PDF-Punkte, y von unten), Ende rechts, Schriftgröße und Schrift.
// `section` markiert einen Unterkapitel-Wechsel (siehe variants.ts).
export type Line = {
  text: string
  page: number
  x: number
  y: number
  size: number
  end?: number
  font?: string
  section?: boolean
}

type Draft = Line & { fonts: Map<string, number> }

// Die Schrift mit den meisten Zeichen gilt für die Zeile („Zun-li: Steche …“ ist Fließtext, nicht fett).
const close = ({ fonts, ...line }: Draft): Line => ({
  ...line,
  text: line.text.replace(/\s+/g, ' ').trim(),
  font: [...fonts].sort((a, b) => b[1] - a[1])[0]?.[0],
})

// Setzt die Textstücke einer Seite zu Zeilen zusammen. Eine neue Zeile beginnt am Zeilenende,
// bei einem Sprung in der Höhe (Bildbeschriftung) oder bei anderer Schriftgröße.
export function toLines(items: Item[], page: number): Line[] {
  const lines: Line[] = []
  let line: Draft | undefined
  for (const item of items) {
    const [, , , , x, y] = item.transform
    const size = Math.round(item.height)
    if (item.str.trim()) {
      if (line && (Math.abs(line.y - y) > line.size / 2 || Math.abs(line.size - size) > 1)) {
        lines.push(close(line))
        line = undefined
      }
      if (!line) line = { text: '', page, x, y, size, end: x, fonts: new Map() }
      // pdf.js lässt Leerzeichen zwischen Textstücken oft weg; eine Lücke auf der Seite ist eins.
      else if (x - (line.end ?? x) > size * 0.15) line.text += ' '
      line.text += item.str
      line.end = x + item.width
      const font = item.fontName ?? ''
      line.fonts.set(font, (line.fonts.get(font) ?? 0) + item.str.trim().length)
    }
    if (item.hasEOL && line) {
      lines.push(close(line))
      line = undefined
    }
  }
  if (line) lines.push(close(line))
  return readingOrder(lines.filter((l) => l.text))
}

// Leseordnung einer Seite: von oben nach unten. Zeilen über (fast) die ganze Breite sind einspaltiger Text;
// dazwischen können schmalere Zeilen in Spalten nebeneinander stehen: erst die linke Spalte, dann die rechte.
export function readingOrder(lines: Line[]): Line[] {
  const sorted = [...lines].sort((a, b) => b.y - a.y || a.x - b.x)
  const left = Math.min(...sorted.map((l) => l.x))
  const width = Math.max(...sorted.map((l) => l.end ?? l.x)) - left
  const out: Line[] = []
  let band: Line[] = []
  for (const line of sorted) {
    if ((line.end ?? line.x) - line.x > 0.6 * width) {
      out.push(...columns(band), line)
      band = []
    } else band.push(line)
  }
  return [...out, ...columns(band)]
}

// Teilt schmale Zeilen (von oben nach unten sortiert) an einer senkrechten Lücke: rechts davon
// mindestens zwei Zeilen, und im Bereich dieser Spalten überquert keine Zeile die Lücke. Was darüber
// oder darunter die Lücke überquert, bleibt davor bzw. danach; weitere Spalten werden genauso geteilt.
function columns(band: Line[]): Line[] {
  for (const at of [...new Set(band.map((l) => Math.floor(l.x) - 1))].sort((a, b) => a - b)) {
    const crosses = (l: Line) => l.x < at && (l.end ?? l.x) > at
    const right = band.flatMap((l, i) => (l.x >= at ? [i] : []))
    if (right.length < 2) continue
    let [top, bottom] = [right[0], right[right.length - 1]]
    while (top > 0 && !crosses(band[top - 1])) top--
    while (bottom < band.length - 1 && !crosses(band[bottom + 1])) bottom++
    const region = band.slice(top, bottom + 1)
    const left = region.filter((l) => l.x < at)
    if (left.length < 2 || region.some(crosses)) continue
    return [
      ...columns(band.slice(0, top)),
      ...columns(left),
      ...columns(region.filter((l) => l.x >= at)),
      ...columns(band.slice(bottom + 1)),
    ]
  }
  return band
}
