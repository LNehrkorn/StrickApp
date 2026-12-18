import type { DraftChapter } from './suggest'

const check = 'Kontrolle: '
const english =
  /\b(the|and|with|knit|purl|stitch(es)?|sts?|rnds?|rows?|repeat|until|cast on|bind off|k\d|p\d|k2tog|ssk|yo)\b/gi
const german =
  /\b(und|die|der|das|mit|rechts|links|maschen?|runden?|reihen?|bis|wiederholen|anschlagen|abketten)\b/gi

// Englisch, wenn englische Strickwörter deutlich häufiger sind als deutsche.
export function isEnglish(chapters: DraftChapter[]) {
  const text = chapters.flatMap((c) => c.sections.flatMap((s) => s.todos.map((t) => t.text))).join(' ')
  const en = text.match(english)?.length ?? 0
  const de = text.match(german)?.length ?? 0
  return en >= 5 && en > de * 2
}

export type Translate = (lines: string[]) => Promise<string[]>

export const translateOnServer: Translate = async (lines) => {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lines }),
  })
  if (!res.ok) throw new Error(`Übersetzung fehlgeschlagen (${res.status})`)
  return ((await res.json()) as { lines: string[] }).lines
}

// Übersetzt Titel und ToDos in Paketen; das Original bleibt in der Notiz stehen.
export async function translateChapters(chapters: DraftChapter[], translate: Translate, batch = 40) {
  const copy = structuredClone(chapters)
  const fields: { get: () => string; set: (de: string) => void }[] = []
  for (const c of copy) {
    fields.push({ get: () => c.title, set: (de) => (c.title = de.slice(0, 120)) })
    for (const s of c.sections) {
      if (s.title) fields.push({ get: () => s.title, set: (de) => (s.title = de.slice(0, 120)) })
      for (const t of s.todos) {
        // Notiz vor dem Text: so hängt der Text sein Original an die schon übersetzte Notiz.
        if (t.note) fields.push({ get: () => t.note, set: (de) => (t.note = de.slice(0, 2000)) })
        const prefix = t.text.startsWith(check) ? check : ''
        const original = t.text.slice(prefix.length)
        fields.push({
          get: () => original,
          set: (de) => {
            t.text = (prefix + de).slice(0, 500)
            t.note = [t.note, `Original: ${original}`].filter(Boolean).join('\n').slice(0, 2000)
          },
        })
      }
    }
  }
  const texts = fields.map((f) => f.get())
  for (let i = 0; i < fields.length; i += batch) {
    const de = await translate(texts.slice(i, i + batch))
    for (const [j, line] of de.entries()) fields[i + j]?.set(line)
  }
  return copy
}
