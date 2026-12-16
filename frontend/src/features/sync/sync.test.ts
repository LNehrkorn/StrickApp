import type { Project } from '@strickapp/shared/project'
import { syncCodeSchema } from '@strickapp/shared/sync'
import { beforeEach, expect, test, vi } from 'vitest'
import { db } from '@/lib/db'
import { SYNC_CODE, syncNow } from './sync'

const project = (id: string, updatedAt: number, title = id): Project => ({
  id,
  title,
  createdAt: 1,
  updatedAt,
  rows: 0,
  chapters: [],
})

beforeEach(async () => {
  localStorage.clear()
  await db.projects.clear()
})

test('der gemeinsame Code ist gültig', () => {
  expect(syncCodeSchema.safeParse(SYNC_CODE).success).toBe(true)
})

test('schickt eigene Änderungen und übernimmt nur neuere vom Server', async () => {
  await db.projects.bulkPut([project('mein', 10), project('beide', 20, 'lokal')])
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    expect(JSON.parse(init.body as string).projects).toHaveLength(2)
    const projects = [project('beide', 15, 'alt'), project('fremd', 30)]
    return new Response(JSON.stringify({ now: 99, projects }))
  })
  vi.stubGlobal('fetch', fetchMock)
  await syncNow()
  expect((await db.projects.get('beide'))?.title).toBe('lokal')
  expect(await db.projects.get('fremd')).toBeDefined()
  expect(localStorage.getItem('syncSince.v2')).toBe('99')

  // Beim zweiten Mal gehen nur neue Änderungen raus.
  fetchMock.mockImplementation(async (_url, init) => {
    expect(JSON.parse(init.body as string)).toMatchObject({ since: 99, projects: [] })
    return new Response(JSON.stringify({ now: 120, projects: [] }))
  })
  await syncNow()
  vi.unstubAllGlobals()
})
