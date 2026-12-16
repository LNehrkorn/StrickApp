// Größenangaben in Anleitungen: „34 (34) 35 (35) …“, abwechselnd ohne und mit Klammer.
const num = String.raw`\d+(?:[.,]\d+)?`
const seriesOf = (t: string) => new RegExp(String.raw`${t}(?:\s*\(${t}\)\s*${t})*(?:\s*\(${t}\))?`, 'g')
const series = seriesOf(num)
const numbers = (match: string) => match.match(new RegExp(num, 'g')) ?? []
// Größennamen dürfen auch Buchstaben sein: „XS (S) M (L) XL“.
const label = String.raw`(?:${num}|\d?X{0,3}[SML])\b`
const labels = seriesOf(label)

export type SizeList = { label: string; sizes: string[] }

// Größenlisten stehen in Zeilen ab „Größe“, z. B. „EU Schuhgrößen: 36 (37) 38 …“.
export function findSizeLists(lines: string[]): SizeList[] {
  const lists: SizeList[] = []
  let inSizes = false
  for (const line of lines) {
    if (/gr(ö|oe)(ß|ss)e/i.test(line)) inSizes = true
    if (!inSizes) continue
    const match = [...line.matchAll(labels)].sort((a, b) => b[0].length - a[0].length)[0]
    const sizes = match?.[0].match(new RegExp(label, 'g')) ?? []
    if (!match || sizes.length < 3) {
      if (lists.length) break // die Liste ist zu Ende
      continue
    }
    // „Größen: UK Schuhgrößen: 3 (4) …“ → „UK“
    const name = line
      .slice(0, match.index)
      .split(':')
      .map((part) => part.replace(/\S*gr(ö|oe)(ß|ss)e\S*/gi, '').trim())
      .filter(Boolean)
      .at(-1)
    lists.push({ label: name || `Größe ${lists.length + 1}`, sizes })
  }
  return lists
}

// Ersetzt jede Reihe mit genau so vielen Werten, wie es Größen gibt, durch den Wert der gewählten Größe.
export const resolveSizes = (text: string, count: number, index: number) =>
  text.replace(series, (match) => {
    const values = numbers(match)
    return values.length === count ? values[index] : match
  })
