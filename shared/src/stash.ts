import { z } from 'zod'

// Ein Garn im Vorrat. Frei ist, was nach Abzug der in Projekten verstrickten Knäuel übrig bleibt.
export const stashYarnSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  color: z.string().trim().max(80),
  skeins: z.number().min(0).max(999), // insgesamt gekauft
  metersPerSkein: z.number().int().min(1).max(9999).optional(),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  deleted: z.boolean().optional(),
})

export type StashYarn = z.infer<typeof stashYarnSchema>
