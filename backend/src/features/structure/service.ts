import { z } from 'zod'

// Ordnet die schon gelesenen Schritte einer Anleitung mit einem Sprachmodell in Kapitel und korrigiert Zähler.
export type Model = (system: string, user: string) => Promise<unknown>

// Vorsichtig niedrig: eine große Anleitung braucht mit mittlerem Nachdenken bis etwa 900 der 10.000
// Gratis-Neuronen am Tag, 5 Importe lassen also gut die Hälfte als Reserve, auch für die Übersetzung.
export const DAILY_LIMIT = 5

const prompt = `Du bekommst eine Strickanleitung als nummerierte Schritte, grob in Kapitel ("# …") und Abschnitte ("## …") eingeteilt.
Die Einteilung kann falsch sein: Überschriften fehlen, Infos stehen zwischen den Schritten, Kapitel sind zerstückelt.
Ordne die Schritte so, wie eine Strickerin sie am besten abarbeitet: Kapitel für die Teile (z. B. Bündchen, Rückenteil, Ärmel, Fertigstellung), darin Abschnitte, wo es hilft.
Regeln:
- Jede Schritt-Nummer kommt genau einmal vor, in der Reihenfolge der Anleitung.
- "knit": false für Kapitel ohne Strickarbeit (Material, Größen, Maschenprobe, Abkürzungen, Tipps, Konstruktion, Pflege, Kontakt).
- Gibt es in einem Kapitel getrennte Anleitungen für links und rechts (Schulter, Vorderteil, Ärmel, Fuß, Handschuh), mach daraus Abschnitte mit den Titeln "Links" und "Rechts". Sonst Abschnitte nur, wenn das Kapitel klar in Teile zerfällt; ein Kapitel ohne Teile hat einen Abschnitt mit Titel "".
- Titel kurz, auf Deutsch, wie in der Anleitung.
- "rows": nur für Schritte, deren Reihen- oder Rundenzahl fehlt oder falsch ist (Angabe in Klammern), mit der richtigen Gesamtzahl; 0 heißt kein Zähler.
Antworte nur mit JSON: {"chapters":[{"title":"…","knit":true,"sections":[{"title":"","steps":[1,2]}]}],"rows":{"5":16}}`

const steps = z.array(z.number().int()).max(2000)
const plan = z.object({
  chapters: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        knit: z.boolean(),
        // Ältere Antworten ohne Abschnitte: die Schritte direkt am Kapitel.
        steps: steps.optional(),
        sections: z
          .array(z.object({ title: z.string().max(120), steps }))
          .max(50)
          .optional(),
      }),
    )
    .max(200),
  rows: z.record(z.string(), z.number().int().min(0).max(10000)).optional(),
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
