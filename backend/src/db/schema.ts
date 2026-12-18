import type { Project } from '@strickapp/shared/project'
import type { StashYarn } from '@strickapp/shared/stash'
import type { Technique } from '@strickapp/shared/technique'
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Ein Projekt, eine Technik oder ein Garn pro Zeile als JSON (`kind`); `space` ist der Hash des Sync-Codes, `syncedAt` die Serverzeit der letzten Änderung.
export const projects = sqliteTable(
  'projects',
  {
    space: text('space').notNull(),
    id: text('id').notNull(),
    updatedAt: integer('updated_at').notNull(),
    syncedAt: integer('synced_at').notNull(),
    data: text('data', { mode: 'json' }).$type<Project | Technique | StashYarn>().notNull(),
    kind: text('kind', { enum: ['project', 'technique', 'yarn'] })
      .notNull()
      .default('project'),
  },
  (t) => [primaryKey({ columns: [t.space, t.id] })],
)

// Wie oft die KI-Erkennung an einem Tag (UTC, wie das Gratis-Kontingent von Workers AI) lief.
export const aiUsage = sqliteTable('ai_usage', {
  day: text('day').primaryKey(),
  count: integer('count').notNull(),
})
