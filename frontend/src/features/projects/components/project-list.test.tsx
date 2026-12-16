import { render, screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { db } from '@/lib/db'
import { ProjectList } from './project-list'

beforeEach(() => db.projects.clear())

test('zeigt einen Hinweis, wenn es noch keine Projekte gibt', async () => {
  render(<ProjectList />)
  expect(await screen.findByText(/Noch keine Projekte/)).toBeInTheDocument()
})

test('listet gespeicherte Projekte', async () => {
  await db.projects.add({ id: '1', title: 'Sailor Slippers', createdAt: 1 })
  render(<ProjectList />)
  expect(await screen.findByText('Sailor Slippers')).toBeInTheDocument()
})
