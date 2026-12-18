import { z } from 'zod'
import type { Project } from './project'
import { projectSchema } from './project'
import type { StashYarn } from './stash'
import { stashYarnSchema } from './stash'
import type { Technique } from './technique'
import { techniqueSchema } from './technique'

// Ein Abgleich: das Gerät schickt seine Änderungen und bekommt alles, was der Server seit `since` gesehen hat.
export const syncRequestSchema = z.object({
  since: z.number().int().min(0),
  projects: z.array(projectSchema).max(500),
  techniques: z.array(techniqueSchema).max(500).default([]), // ältere Geräte schicken keine
  yarns: z.array(stashYarnSchema).max(500).default([]),
})

export type SyncRequest = z.input<typeof syncRequestSchema>
export type SyncResponse = { now: number; projects: Project[]; techniques: Technique[]; yarns: StashYarn[] }

// Der Sync-Code ist Schlüssel und Passwort zugleich: Geräte mit demselben Code teilen ihre Projekte.
export const syncCodeSchema = z.string().regex(/^[A-Z2-9]{5}(-[A-Z2-9]{5}){3}$/)
