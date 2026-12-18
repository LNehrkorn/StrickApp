import { z } from 'zod'

// Eine Technik-Notiz: wie man etwas gemacht hat, fürs nächste Mal. Schritte verweisen per ID darauf.
export const techniqueSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(120),
  note: z.string().max(5000),
  photos: z.array(z.uuid()).max(30).optional(),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  deleted: z.boolean().optional(),
})

export type Technique = z.infer<typeof techniqueSchema>
