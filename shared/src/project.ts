import { z } from 'zod'

export const projectSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  createdAt: z.number().int(),
})

export type Project = z.infer<typeof projectSchema>
