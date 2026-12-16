import type { Line } from './lines'

// Zwei Spalten mit Überschriften auf gleicher Höhe, z. B. „Linker Fuß:“ und „Rechter Fuß:“,
// werden Unterkapitel: erst die linke Spalte, dann die rechte, danach geht der Text ohne Unterkapitel weiter.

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

// Die Zeilen einer Spalte: bis zum Seitenwechsel, einem Sprung nach oben, einer Leerzeile oder Text links davon.
function column(lines: Line[], h: number) {
  const out: number[] = []
  for (let i = h + 1, prev = lines[h]; i < lines.length; prev = lines[i++]) {
    const line = lines[i]
    const gap = prev.y - line.y
    if (line.page !== prev.page || gap <= 0 || (i > h + 1 && gap > 1.8 * line.size)) break
    if (line.x < lines[h].x - 100) break
    out.push(i)
  }
  return out
}

// Ein Unterkapitel-Wechsel; leerer Titel = weiter ohne Unterkapitel.
const marker = (at: Line, text: string): Line => ({ ...at, text, section: true })

// Spalten stehen in der PDF oft erst am Seitenende, deshalb rücken sie an ihre Stelle auf der Seite.
export function arrangeVariants(lines: Line[]) {
  const moved = new Set<number>()
  const groups = headerPairs(lines).map((pair) => {
    const [left, right] = pair.sort((a, b) => lines[a].x - lines[b].x)
    const group = [left, right].flatMap((h) => {
      const rows = column(lines, h)
      for (const i of [h, ...rows]) moved.add(i)
      return [marker(lines[h], label(lines[h])), ...rows.map((i) => lines[i])]
    })
    return [...group, marker(lines[left], '')]
  })
  const out = lines.filter((_, i) => !moved.has(i))
  for (const group of groups) {
    const top = group[0]
    const at = out.findIndex(
      (l) => !group.includes(l) && !l.section && ((l.page === top.page && l.y < top.y) || l.page > top.page),
    )
    out.splice(at < 0 ? out.length : at, 0, ...group)
  }
  return out
}
