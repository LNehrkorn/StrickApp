import type { Project } from '@strickapp/shared/project'
import type { Technique } from '@strickapp/shared/technique'
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Ein Projekt oder eine Technik pro Zeile als JSON (`kind`); `space` ist der Hash des Sync-Codes, `syncedAt` die Serverzeit der letzten Änderung.
export const projects = sqliteTable(
  'projects',
  {
    space: text('space').notNull(),
    id: text('id').notNull(),
    updatedAt: integer('updated_at').notNull(),
    syncedAt: integer('synced_at').notNull(),
    data: text('data', { mode: 'json' }).$type<Project | Technique>().notNull(),
    kind: text('kind', { enum: ['project', 'technique'] })
      .notNull()
      .default('project'),
  },
  (t) => [primaryKey({ columns: [t.space, t.id] })],
)
