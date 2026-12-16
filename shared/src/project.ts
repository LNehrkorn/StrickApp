import { z } from 'zod'

const count = z.number().int().min(0)

// Ein Zähler gehört genau zu einem ToDo. Jeder Tipp auf Plus zählt `step` weiter.
export const counterSchema = z.object({
  value: count,
  step: z.number().int().min(1),
  unit: z.string().trim().min(1).max(30),
  target: z.number().int().min(1).optional(),
  // Reihen pro Rapport, z. B. 4 bei „Reihe 1–4 dreimal“: dann ist target = 12 und die App zeigt „Rapport 2/3“.
  rapport: z.number().int().min(1).optional(),
  // Zählt der Zähler Reihen, laufen Kapitel- und Projektreihen mit. Beim Nähen oder Maschenaufnehmen nicht.
  countsRows: z.boolean(),
})

export const todoSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(500),
  note: z.string().max(2000),
  done: z.boolean(),
  counter: counterSchema.optional(),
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
})

export type Counter = z.infer<typeof counterSchema>
export type Todo = z.infer<typeof todoSchema>
export type Section = z.infer<typeof sectionSchema>
export type Chapter = z.infer<typeof chapterSchema>
export type Project = z.infer<typeof projectSchema>
