import type { Project } from '@strickapp/shared/project'
import type { SyncRequest, SyncResponse } from '@strickapp/shared/sync'
import type { Technique } from '@strickapp/shared/technique'
import type { Item, Kind, SyncRepository } from './repository'

// Pro Projekt und Technik gewinnt die neueste Änderung (updatedAt vom Gerät).
export async function sync(
  repo: SyncRepository,
  space: string,
  { since, projects, techniques = [] }: SyncRequest,
  now = Date.now(),
): Promise<SyncResponse> {
  const incoming: [Kind, Item][] = [
    ...projects.map((p) => ['project', p] as [Kind, Item]),
    ...techniques.map((t) => ['technique', t] as [Kind, Item]),
  ]
  for (const [kind, item] of incoming) {
    const stored = await repo.find(space, item.id)
    if (!stored || item.updatedAt > stored.updatedAt) await repo.save(space, kind, item, now)
  }
  const changed = await repo.changedSince(space, since)
  return {
    now,
    projects: changed.filter((r) => r.kind === 'project').map((r) => r.data as Project),
    techniques: changed.filter((r) => r.kind === 'technique').map((r) => r.data as Technique),
  }
}
