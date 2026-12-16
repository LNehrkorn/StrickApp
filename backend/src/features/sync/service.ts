import type { SyncRequest, SyncResponse } from '@strickapp/shared/sync'
import type { SyncRepository } from './repository'

// Pro Projekt gewinnt die neueste Änderung (updatedAt vom Gerät).
export async function sync(
  repo: SyncRepository,
  space: string,
  { since, projects }: SyncRequest,
  now = Date.now(),
): Promise<SyncResponse> {
  for (const project of projects) {
    const stored = await repo.find(space, project.id)
    if (!stored || project.updatedAt > stored.updatedAt) await repo.save(space, project, now)
  }
  return { now, projects: await repo.changedSince(space, since) }
}
