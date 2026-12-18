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
// Größennamen dürfen auch „36/37“ oder Buchstaben sein: „XS (S, M, L, XL)“, „XS/S (M/L) XL/XXL“, „2XL“, „1X“, „Small“.
const letter = String.raw`(?:\d?X{0,4}[SML]|\dX|(?:Extra[- ])?(?:Small|Medium|Large))`
const label = String.raw`(?:\d+/\d+|${num}|${letter}(?:/${letter})?)\b`
const labels = seriesOf(label, false)
// Ohne Klammern: „S/M/L/XL“, „S - M - L“ (DROPS), „S, M, L“, „36/38 und 40/42“, „XS S M L“.
const single = String.raw`(?:\d+/\d+|\d+(?:[.,]\d+)?|${letter})\b`
const plain = new RegExp(String.raw`${single}(?:(?:\s*(?:[,;|/–-]|\bund\b|\band\b)\s*|\s+)${single})+`, 'g')
const plainSizes = (text: string) =>
  ([...text.matchAll(plain)].sort((a, b) => b[0].length - a[0].length)[0]?.[0] ?? '').match(
    new RegExp(single, 'g'),
  ) ?? []

export type SizeList = { label: string; sizes: string[] }

const sizeWord = /gr(ö|oe)(ß|ss)e|\bgr\.|\bsizes?\b|to fit/i

// Größenlisten stehen in der Zeile mit „Größe/Size“ und in direkt folgenden Maßzeilen („Brustumfang 80 (88) cm“).
export function findSizeLists(lines: string[]): SizeList[] {
  const lists: SizeList[] = []
  let joined = -1
  for (const [i, text] of lines.entries()) {
    if (i === joined) continue
    // „Größen:“ allein in einer Zeile: die Größen stehen in der nächsten.
    const alone = !lists.length && /^\W*\S*(gr(ö|oe)(ß|ss)en?|sizes?)\W*$/i.test(text)
    const line = alone ? `${text} ${lines[i + 1] ?? ''}` : text
    const match = [...line.matchAll(labels)].sort((a, b) => b[0].length - a[0].length)[0]
    const bracketed = match?.[0].match(new RegExp(label, 'g')) ?? []
    const keyword = line.match(sizeWord)
    const sizes =
      bracketed.length >= 2 || lists.length || !keyword
        ? bracketed
        : plainSizes(line.slice((keyword.index ?? 0) + keyword[0].length))
    const rest = match ? line.slice((match.index ?? 0) + match[0].length).trim() : ''
    const fits =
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
      .slice(0, bracketed.length >= 2 ? match?.index : keyword?.index)
      .split(':')
      .map((part) => part.replace(/\S*(gr(ö|oe)(ß|ss)e|sizes?)\S*|\bgr\./gi, '').trim())
      .filter(Boolean)
      .at(-1)
    if (alone) joined = i + 1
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
  // Oft steht irgendwo eine Kopfzeile wie „XS S M L XL“, nur ohne das Wort „Größe“.
  const header = lines
    .map((l) => l.match(new RegExp(String.raw`(?<![\w/])${letter}(?:/${letter})?(?![\w/])`, 'g')) ?? [])
    .find((names) => names.length === count)
  return [{ label: 'Größe', sizes: header ?? Array.from({ length: count }, (_, i) => String(i + 1)) }]
}

// Ersetzt jede Reihe mit genau so vielen Werten, wie es Größen gibt, durch den Wert der gewählten Größe.
// Ab 3 Größen auch mit Bindestrich wie bei DROPS: „68-76-84 M“ (zwei Werte wären eine Spanne „250-300 g“).
export const resolveSizes = (text: string, count: number, index: number) =>
  text
    .replace(
      count >= 3
        ? new RegExp(
            String.raw`(?<![\d.,-])\d+(?:[.,]\d+)?(?:\s?-\s?\d+(?:[.,]\d+)?){${count - 1}}(?![\d-])`,
            'g',
          )
        : /$^/,
      (match) => match.split(/\s?-\s?/)[index],
    )
    .replace(series, (match) => {
      const values = numbers(match)
      return values.length === count ? values[index] + (/\d\.(\s|[)\]]|$)/.test(match) ? '.' : '') : match
    })
