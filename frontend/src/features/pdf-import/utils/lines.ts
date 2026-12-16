// Ein Textstück, wie pdf.js es liefert (nur die Felder, die wir brauchen).
export type Item = { str: string; transform: number[]; width: number; height: number; hasEOL: boolean }

// Eine Textzeile der PDF mit Position (PDF-Punkte, y von unten) und Schriftgröße.
// `section` markiert einen Unterkapitel-Wechsel (siehe variants.ts).
export type Line = { text: string; page: number; x: number; y: number; size: number; section?: boolean }

const clean = (line: Line) => ({ ...line, text: line.text.replace(/\s+/g, ' ').trim() })

// Setzt die Textstücke einer Seite zu Zeilen zusammen. Eine neue Zeile beginnt am Zeilenende,
// bei einem Sprung in der Höhe (Bildbeschriftung) oder bei anderer Schriftgröße.
export function toLines(items: Item[], page: number): Line[] {
  const lines: Line[] = []
  let line: Line | undefined
  let end = 0
  for (const item of items) {
    const [, , , , x, y] = item.transform
    const size = Math.round(item.height)
    if (item.str.trim()) {
      if (line && (Math.abs(line.y - y) > line.size / 2 || Math.abs(line.size - size) > 1)) {
        lines.push(clean(line))
        line = undefined
      }
      if (!line) line = { text: '', page, x, y, size }
      // pdf.js lässt Leerzeichen zwischen Textstücken oft weg; eine Lücke auf der Seite ist eins.
      else if (x - end > size * 0.15) line.text += ' '
      line.text += item.str
      end = x + item.width
    }
    if (item.hasEOL && line) {
      lines.push(clean(line))
      line = undefined
    }
  }
  if (line) lines.push(clean(line))
  return lines.filter((l) => l.text)
}
