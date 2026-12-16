import type { Project } from '@strickapp/shared/project'
import { and, eq, gte } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { projects } from '../../db/schema'

export type SyncRepository = {
  find(space: string, id: string): Promise<Project | undefined>
  save(space: string, project: Project, syncedAt: number): Promise<void>
  changedSince(space: string, since: number): Promise<Project[]>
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
    async save(space, project, syncedAt) {
      const row = { space, id: project.id, updatedAt: project.updatedAt, syncedAt, data: project }
      await db
        .insert(projects)
        .values(row)
        .onConflictDoUpdate({ target: [projects.space, projects.id], set: row })
    },
    async changedSince(space, since) {
      const rows = await db
        .select({ data: projects.data })
        .from(projects)
        .where(and(eq(projects.space, space), gte(projects.syncedAt, since)))
      return rows.map((r) => r.data)
    },
  }
}
