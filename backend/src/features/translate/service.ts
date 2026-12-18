// Schickt Zeilen einer englischen Strickanleitung an ein Sprachmodell und bekommt genauso viele deutsche zurück.
export type Model = (messages: { role: 'system' | 'user'; content: string }[]) => Promise<unknown>

const prompt = `Du übersetzt englische Strickanleitungen ins Deutsche.
Nutze deutsche Strick-Begriffe und Kürzel: k = re (rechts), p = li (links), st/sts = M (Masche/Maschen),
k2tog = 2 M re zusammenstricken, ssk = 2 M re überzogen zusammenstricken, M1L = Zun-li, M1R = Zun-re,
yo = Umschlag, rnd = Runde, row = Reihe, RS/WS = Hinreihe/Rückreihe, CO = anschlagen, BO = abketten, pm/sm = Markierer setzen/abheben, rep = wiederholen.
Zahlen, Größenangaben in Klammern und Sternchen bleiben genau gleich. Übersetze nur, erkläre nichts.
Antworte nur mit einem JSON-Array aus Strings, eins pro Eingabezeile, in derselben Reihenfolge.`

// Holt das Array aus der Antwort, auch wenn das Modell Text drumherum schreibt.
export function parseLines(response: unknown, count: number) {
  const text = typeof response === 'string' ? response : JSON.stringify(response)
  const json = text.slice(text.indexOf('['), text.lastIndexOf(']') + 1)
  try {
    const lines: unknown = JSON.parse(json)
    if (Array.isArray(lines) && lines.length === count && lines.every((l) => typeof l === 'string'))
      return lines
  } catch {}
  return undefined
}

export async function translate(model: Model, lines: string[]) {
  const response = await model([
    { role: 'system', content: prompt },
    { role: 'user', content: JSON.stringify(lines) },
  ])
  return parseLines(response, lines.length)
}
