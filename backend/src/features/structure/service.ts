import { z } from 'zod'

// Liest mit einem Sprachmodell die Größen einer Anleitung und ordnet ihre schon gelesenen Absätze in Kapitel.
export type Model = (system: string, user: string) => Promise<unknown>

// Vorsichtig niedrig: eine große Anleitung braucht etwa 300–600 der 10.000 Gratis-Neuronen am Tag,
// 5 Importe lassen also reichlich Reserve, auch für die Übersetzung.
export const DAILY_LIMIT = 5

const prompt = `Du bekommst eine Strickanleitung: zuerst den Anfang als Rohtext, dann alle Absätze nummeriert, grob in Kapitel ("# …") und Abschnitte ("## …") eingeteilt.
Die Einteilung kann falsch sein: Überschriften fehlen, Infos stehen zwischen den Absätzen, Kapitel sind zerstückelt.
Aufgaben:
1. "sizes": Welche Größen bietet die Anleitung an, genau so geschrieben wie dort (z. B. ["XS","S","M","L"] oder ["36/38","40/42"]), in der Reihenfolge, in der die Zahlen für die Größen in der Anleitung stehen. Gibt es zusätzlich passende Maße (z. B. Brustumfang, EU-Schuhgröße), als weitere Liste mit gleich vielen Einträgen. Keine Größen: [].
2. "chapters": Ordne die Absätze so, wie eine Strickerin sie am besten abarbeitet: Kapitel für die Teile (z. B. Bündchen, Rückenteil, Ärmel, Fertigstellung), darin Abschnitte.
Regeln:
- Jede Absatz-Nummer kommt genau einmal vor, in der Reihenfolge der Anleitung.
- "knit": false für Kapitel ohne Strickarbeit (Material, Größen, Maschenprobe, Abkürzungen, Tipps, Konstruktion, Pflege, Kontakt).
- Gibt es in einem Kapitel getrennte Anleitungen für links und rechts (Schulter, Vorderteil, Ärmel, Fuß, Handschuh), mach daraus Abschnitte mit den Titeln "Links" und "Rechts". Sonst Abschnitte nur, wenn das Kapitel klar in Teile zerfällt; ein Kapitel ohne Teile hat einen Abschnitt mit Titel "".
- Titel kurz und in der Sprache der Anleitung.
Antworte nur mit JSON: {"sizes":[{"label":"Größe","sizes":["S","M","L"]}],"chapters":[{"title":"…","knit":true,"sections":[{"title":"","steps":[1,2]}]}]}`

const plan = z.object({
  sizes: z
    .array(z.object({ label: z.string().max(60), sizes: z.array(z.string().min(1).max(20)).min(2).max(20) }))
    .max(5)
    .optional(),
  chapters: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        knit: z.boolean(),
        sections: z
          .array(z.object({ title: z.string().max(120), steps: z.array(z.number().int()).max(2000) }))
          .max(50),
      }),
    )
    .max(200),
})
export type Plan = z.infer<typeof plan>

// Holt das JSON aus der Antwort, egal ob das Modell es als Text, Chat- oder Responses-Antwort liefert.
export function parsePlan(response: unknown): Plan | undefined {
  const r = response as {
    response?: unknown
    output_text?: unknown
    choices?: { message?: { content?: unknown } }[]
    output?: { type?: string; content?: { text?: unknown }[] }[]
  }
  // Bei Responses-Antworten steht vor der Nachricht das Nachdenken des Modells; nur die Nachricht zählt.
  const message = r?.output
    ?.filter((o) => o.type === 'message')
    .flatMap((o) => o.content ?? [])
    .find((c) => typeof c.text === 'string')?.text
  const raw =
    typeof response === 'string'
      ? response
      : (r?.output_text ?? message ?? r?.choices?.[0]?.message?.content ?? r?.response)
  const text = typeof raw === 'string' ? raw : JSON.stringify(raw ?? null)
  try {
    return plan.parse(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)))
  } catch {
    return undefined
  }
}

export const structure = async (model: Model, outline: string) => parsePlan(await model(prompt, outline))
