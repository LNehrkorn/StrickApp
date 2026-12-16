import type { Line } from './lines'

// Zwei Spalten mit Überschriften auf gleicher Höhe, z. B. „Linker Fuß:“ und „Rechter Fuß:“.
export type Variant = { labels: string[] }

const label = (line: Line) => line.text.replace(/:$/, '').trim()
const isCandidate = (line: Line) =>
  line.text.length <= 40 && /^[^:]+:?$/.test(line.text) && !/[.,!?]$/.test(line.text)

function headerPairs(lines: Line[]) {
  const pairs: [number, number][] = []
  lines.forEach((a, i) => {
    if (!isCandidate(a)) return
    const j = lines.findIndex(
      (b, k) =>
        k > i &&
        isCandidate(b) &&
        label(b) !== label(a) &&
        (a.text.endsWith(':') || b.text.endsWith(':')) &&
        b.page === a.page &&
        Math.abs(b.y - a.y) <= 3 &&
        Math.abs(b.x - a.x) > 100,
    )
    if (j >= 0) pairs.push([i, j])
  })
  return pairs
}

// Ordnet jede Zeile unter einer Spaltenüberschrift ihrer Variante zu.
function tag(lines: Line[]) {
  const variantOf = new Map<number, string>()
  const headers = new Set<number>()
  const groups = new Map<string, Variant>()
  for (const pair of headerPairs(lines)) {
    const labels = pair.map((i) => label(lines[i]))
    groups.set([...labels].sort().join('|'), { labels: labels.sort((a, b) => a.localeCompare(b)) })
    for (const h of pair) {
      headers.add(h)
      // Die Spalte endet beim Seitenwechsel, bei einem Sprung nach oben oder einer Leerzeile.
      for (let i = h + 1, prev = lines[h]; i < lines.length; prev = lines[i++]) {
        const line = lines[i]
        const gap = prev.y - line.y
        if (line.page !== prev.page || gap <= 0 || (i > h + 1 && gap > 1.8 * line.size)) break
        if (Math.abs(line.x - lines[h].x) > 100 && line.x < lines[h].x) break
        variantOf.set(i, label(lines[h]))
      }
    }
  }
  return { variantOf, headers, variants: [...groups.values()] }
}

export const findVariants = (lines: Line[]) => tag(lines).variants

// Behält nur die gewählten Spalten; die Spaltenüberschriften selbst fallen weg.
// Spalten stehen in der PDF oft erst am Seitenende, deshalb rücken sie an ihre Stelle auf der Seite.
export function chooseVariants(lines: Line[], chosen: string[]) {
  const { variantOf, headers } = tag(lines)
  const out: Line[] = []
  let column: Line[] = []
  const place = () => {
    const top = column[0]
    if (!top) return
    const at = out.findIndex((l) => l.page === top.page && l.y < top.y)
    out.splice(at < 0 ? out.length : at, 0, ...column)
    column = []
  }
  lines.forEach((line, i) => {
    const v = variantOf.get(i)
    if (headers.has(i)) place()
    else if (v === undefined) {
      place()
      out.push(line)
    } else if (v !== undefined && chosen.includes(v)) column.push(line)
  })
  place()
  return out
}
