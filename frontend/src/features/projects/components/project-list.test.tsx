import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test } from 'vitest'
import { db } from '@/lib/db'
import { ProjectList } from './project-list'

beforeEach(() => db.projects.clear())

const renderList = () =>
  render(
    <MemoryRouter>
      <ProjectList />
    </MemoryRouter>,
  )

test('zeigt einen Hinweis, wenn es noch keine Projekte gibt', async () => {
  renderList()
  expect(await screen.findByText(/Noch keine Projekte/)).toBeInTheDocument()
})

test('listet gespeicherte Projekte mit Link', async () => {
  await db.projects.add({
    id: '1',
    title: 'Sailor Slippers',
    createdAt: 1,
    updatedAt: 1,
    rows: 0,
    chapters: [],
  })
  renderList()
  expect((await screen.findByText('Sailor Slippers')).closest('a')).toHaveAttribute('href', '/p/1')
})

test('blendet gelöschte Projekte aus', async () => {
  const base = { createdAt: 1, updatedAt: 1, rows: 0, chapters: [] }
  await db.projects.bulkAdd([
    { id: '1', title: 'Schal', ...base },
    { id: '2', title: 'Weg damit', deleted: true, ...base },
  ])
  renderList()
  expect(await screen.findByText('Schal')).toBeInTheDocument()
  expect(screen.queryByText('Weg damit')).not.toBeInTheDocument()
})
