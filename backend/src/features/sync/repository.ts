import { and, eq, gte } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { projects } from '../../db/schema'

export type Kind = 'project' | 'technique' | 'yarn'
export type Item = { id: string; updatedAt: number }

export type SyncRepository = {
  find(space: string, id: string): Promise<Item | undefined>
  save(space: string, kind: Kind, item: Item, syncedAt: number): Promise<void>
  changedSince(space: string, since: number): Promise<{ kind: Kind; data: Item }[]>
}

export function d1Repository(d1: D1Database): SyncRepository {
  const db = drizzle(d1)
  return {
    async find(space, id) {
      const [row] = await db
        .select({ data: projects.data })
        .from(projects)
        .where(and(eq(projects.space, space), eq(projects.id, id)))
      return row?.data
    },
    async save(space, kind, item, syncedAt) {
      // Die Daten sind vorher per Zod geprüft; hier nur noch als JSON ablegen.
      const row = { space, id: item.id, kind, updatedAt: item.updatedAt, syncedAt, data: item as never }
      await db
        .insert(projects)
        .values(row)
        .onConflictDoUpdate({ target: [projects.space, projects.id], set: row })
    },
    async changedSince(space, since) {
      return db
        .select({ kind: projects.kind, data: projects.data })
        .from(projects)
        .where(and(eq(projects.space, space), gte(projects.syncedAt, since)))
    },
  }
}
