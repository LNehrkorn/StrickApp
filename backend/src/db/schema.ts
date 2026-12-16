import type { Project } from '@strickapp/shared/project'
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Ein Projekt pro Zeile als JSON; `space` ist der Hash des Sync-Codes, `syncedAt` die Serverzeit der letzten Änderung.
export const projects = sqliteTable(
  'projects',
  {
    space: text('space').notNull(),
    id: text('id').notNull(),
    updatedAt: integer('updated_at').notNull(),
    syncedAt: integer('synced_at').notNull(),
    data: text('data', { mode: 'json' }).$type<Project>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.space, t.id] })],
)
