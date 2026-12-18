// Größenangaben in Anleitungen, je Größe ein Wert:
// „34 (34) 35 (35)“, „88 (96, 104)“, „40 [44: 48]“, „52/56/60“, auch Spannen wie „250-300 (300) 350“.
const num = String.raw`\d+(?:[.,]\d+)?(?:[-–]\d+(?:[.,]\d+)?)?`
const group = (t: string) => String.raw`[([]\s*${t}(?:\s*[,;:]\s*${t})*\s*[)\]]`
const seriesOf = (t: string, slash: boolean) =>
  new RegExp(
    String.raw`${t}(?:\s*${group(t)}(?:\s*${t})?)+${slash ? String.raw`|${t}(?:\s*/\s*${t})+` : ''}`,
    'g',
  )
// Auch Ordnungszahlen: „in jeder 14. (14.) 12. Runde“.
const series = seriesOf(String.raw`${num}\.?`, true)
const numbers = (match: string) => match.match(new RegExp(num, 'g')) ?? []
// Größennamen dürfen auch „36/37“ oder Buchstaben sein: „XS (S, M, L, XL)“, „XS/S (M/L) XL/XXL“, „2XL“.
const letter = String.raw`\d?X{0,3}[SML]`
const label = String.raw`(?:\d+/\d+|${num}|${letter}(?:/${letter})?)\b`
const labels = seriesOf(label, false)

export type SizeList = { label: string; sizes: string[] }

const sizeWord = /gr(ö|oe)(ß|ss)e|\bsizes?\b|to fit/i

// Größenlisten stehen in der Zeile mit „Größe/Size“ und in direkt folgenden Maßzeilen („Brustumfang 80 (88) cm“).
export function findSizeLists(lines: string[]): SizeList[] {
  const lists: SizeList[] = []
  for (const line of lines) {
    const match = [...line.matchAll(labels)].sort((a, b) => b[0].length - a[0].length)[0]
    const sizes = match?.[0].match(new RegExp(label, 'g')) ?? []
    const rest = match ? line.slice((match.index ?? 0) + match[0].length).trim() : ''
    const fits =
      match &&
      sizes.length >= 2 &&
      (lists.length
        ? sizes.length === lists[0].sizes.length && /^(cm|mm|in|inches|zoll|")?\.?$/i.test(rest)
        : sizeWord.test(line))
    if (!fits) {
      if (lists.length) break // die Liste ist zu Ende
      continue
    }
    // „Größen: UK Schuhgrößen: 3 (4) …“ → „UK“
    const name = line
      .slice(0, match.index)
      .split(':')
      .map((part) => part.replace(/\S*(gr(ö|oe)(ß|ss)e|sizes?)\S*/gi, '').trim())
      .filter(Boolean)
      .at(-1)
    lists.push({ label: name || (lists.length ? 'Maß' : 'Größe'), sizes })
  }
  return lists.length ? lists : guessSizeCount(lines)
}

// Ohne Größenzeile: die häufigste Anzahl an Werten pro Zahlenreihe ist die Anzahl der Größen.
function guessSizeCount(lines: string[]): SizeList[] {
  const counts = new Map<number, number>()
  for (const m of lines.join('\n').match(series) ?? []) {
    const n = numbers(m).length
    counts.set(n, (counts.get(n) ?? 0) + 1)
  }
  const [count, seen] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]
  if (count < 2 || seen < 3) return []
  return [{ label: 'Größe', sizes: Array.from({ length: count }, (_, i) => String(i + 1)) }]
}

// Ersetzt jede Reihe mit genau so vielen Werten, wie es Größen gibt, durch den Wert der gewählten Größe.
export const resolveSizes = (text: string, count: number, index: number) =>
  text.replace(series, (match) => {
    const values = numbers(match)
    return values.length === count ? values[index] + (/\d\.(\s|[)\]]|$)/.test(match) ? '.' : '') : match
  })
