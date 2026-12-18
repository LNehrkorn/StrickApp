import { z } from 'zod'

const count = z.number().int().min(0)

// Ein Zähler gehört genau zu einem ToDo. Jeder Tipp auf Plus zählt `step` weiter.
export const counterSchema = z.object({
  value: count,
  step: z.number().int().min(1),
  unit: z.string().trim().min(1).max(30),
  target: z.number().int().min(1).optional(),
  // Zählt der Zähler Reihen, laufen Kapitel- und Projektreihen mit. Beim Nähen oder Maschenaufnehmen nicht.
  countsRows: z.boolean(),
})

export const todoSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(500),
  note: z.string().max(2000),
  done: z.boolean(),
  counter: counterSchema.optional(),
  photos: z.array(z.uuid()).max(30).optional(), // IDs der Fotos; die Bilder liegen auf dem Gerät und in R2
  technique: z.uuid().optional(), // verknüpfte Technik-Notiz
})

export const sectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().max(120), // leer = Kapitel ohne Unterabschnitte
  todos: z.array(todoSchema),
})

export const chapterSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  // Kapitel ist fertig nach so vielen erledigten ToDos; ohne Angabe nach allen.
  doneAfter: z.number().int().min(1).optional(),
  rows: count,
  sections: z.array(sectionSchema),
})

export const projectSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  rows: count,
  chapters: z.array(chapterSchema),
  // Die Anleitung als PDF; die Datei selbst liegt auf dem Gerät und im Backend unter der Projekt-ID.
  pdf: z.object({ name: z.string().max(200) }).optional(),
  photos: z.array(z.uuid()).max(30).optional(),
  // Garn-Tracker, nur wenn eingeschaltet. Knäuel in halben Schritten.
  yarn: z
    .object({
      name: z.string().trim().max(80),
      color: z.string().trim().max(80),
      skeins: z.number().min(0).max(999), // vorhanden
      used: z.number().min(0).max(999), // schon verbraucht
      metersPerSkein: z.number().int().min(1).max(9999).optional(),
      stashId: z.uuid().optional(), // Garn aus „Mein Garn“
    })
    .optional(),
  // Fertig ohne Anleitung, z. B. ein Projekt von vor der App; steht direkt in der Fertig-Galerie.
  finished: z.boolean().optional(),
  // Gelöschte Projekte bleiben als Markierung, damit das Löschen auf alle Geräte synchronisiert wird.
  deleted: z.boolean().optional(),
})

export type Counter = z.infer<typeof counterSchema>
export type Todo = z.infer<typeof todoSchema>
export type Section = z.infer<typeof sectionSchema>
export type Chapter = z.infer<typeof chapterSchema>
export type Project = z.infer<typeof projectSchema>
export type Yarn = NonNullable<Project['yarn']>
