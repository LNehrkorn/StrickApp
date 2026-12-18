import type { Project } from '@strickapp/shared/project'
import type { SyncResponse } from '@strickapp/shared/sync'
import { expect, test } from 'vitest'
import type { Item, Kind, SyncRepository } from './repository'
import { syncRoutes } from './routes'
import { sync } from './service'

function memoryRepo(): SyncRepository {
  const rows = new Map<string, { kind: Kind; data: Item; syncedAt: number }>()
  return {
    find: async (space, id) => rows.get(`${space}/${id}`)?.data,
    save: async (space, kind, data, syncedAt) =>
      void rows.set(`${space}/${data.id}`, { kind, data, syncedAt }),
    changedSince: async (space, since) =>
      [...rows]
        .filter(([k, r]) => k.startsWith(`${space}/`) && r.syncedAt >= since)
        .map(([, { kind, data }]) => ({ kind, data })),
  }
}

const project = (updatedAt: number, title = 'Socken'): Project => ({
  id: 'p1',
  title,
  createdAt: 1,
  updatedAt,
  rows: 0,
  chapters: [],
})

test('neuere Änderung gewinnt, ältere wird ignoriert', async () => {
  const repo = memoryRepo()
  await sync(repo, 's', { since: 0, projects: [project(5, 'neu')] }, 100)
  const res = await sync(repo, 's', { since: 0, projects: [project(3, 'alt')] }, 200)
  expect(res.projects.map((p) => p.title)).toEqual(['neu'])
})

test('liefert nur Änderungen seit since und nur aus dem eigenen Bereich', async () => {
  const repo = memoryRepo()
  await sync(repo, 's', { since: 0, projects: [project(5)] }, 100)
  await sync(repo, 'andere', { since: 0, projects: [project(9, 'fremd')] }, 150)
  expect((await sync(repo, 's', { since: 101, projects: [] }, 200)).projects).toEqual([])
  expect((await sync(repo, 's', { since: 100, projects: [] }, 200)).projects).toHaveLength(1)
})

test('Route lehnt fehlenden Code und kaputte Daten ab', async () => {
  const app = syncRoutes(memoryRepo)
  const post = (headers: Record<string, string>, body: unknown) =>
    app.request('/', { method: 'POST', headers, body: JSON.stringify(body) })
  expect((await post({}, { since: 0, projects: [] })).status).toBe(401)
  const auth = { Authorization: 'Bearer ABCDE-FGHJK-LMNPQ-RSTUV' }
  expect((await post(auth, { since: -1 })).status).toBe(400)
  const ok = await post(auth, { since: 0, projects: [project(5)] })
  expect(ok.status).toBe(200)
  expect(((await ok.json()) as SyncResponse).projects).toHaveLength(1)
})

test('Techniken laufen getrennt von Projekten mit', async () => {
  const repo = memoryRepo()
  const technique = { id: crypto.randomUUID(), title: 'Zun-li', note: '', createdAt: 1, updatedAt: 2 }
  const res = await sync(repo, 's', { since: 0, projects: [project(5)], techniques: [technique] }, 100)
  expect(res.projects.map((p) => p.id)).toEqual(['p1'])
  expect(res.techniques).toEqual([technique])
})
