import type { Project } from '@strickapp/shared/project'
import { expect, test } from 'vitest'
import { usedOf } from './stash'

const project = (stashId: string | undefined, used: number, deleted?: boolean): Project => ({
  id: crypto.randomUUID(),
  title: 'x',
  createdAt: 1,
  updatedAt: 1,
  rows: 0,
  chapters: [],
  deleted,
  yarn: { name: '', color: '', skeins: 5, used, stashId },
})

test('zählt nur verstricktes Garn aus nicht gelöschten Projekten', () => {
  expect(usedOf('a', [project('a', 2), project('a', 1.5), project('b', 3), project('a', 4, true)])).toBe(3.5)
  expect(usedOf('a', [project(undefined, 2)])).toBe(0)
})
