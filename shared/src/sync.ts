import { z } from 'zod'
import { projectSchema } from './project'

// Ein Abgleich: das Gerät schickt seine Änderungen und bekommt alles, was der Server seit `since` gesehen hat.
export const syncRequestSchema = z.object({
  since: z.number().int().min(0),
  projects: z.array(projectSchema).max(500),
})

export type SyncRequest = z.infer<typeof syncRequestSchema>
export type SyncResponse = { now: number; projects: SyncRequest['projects'] }

// Der Sync-Code ist Schlüssel und Passwort zugleich: Geräte mit demselben Code teilen ihre Projekte.
export const syncCodeSchema = z.string().regex(/^[A-Z2-9]{5}(-[A-Z2-9]{5}){3}$/)
