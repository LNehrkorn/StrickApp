import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test } from 'vitest'
import { db } from '@/lib/db'
import { ProjectView } from './project-view'

beforeEach(async () => {
  await db.projects.clear()
  await db.projects.add({
    id: 'p',
    title: 'Sailor Slippers',
    createdAt: 0,
    updatedAt: 0,
    rows: 0,
    chapters: [
      {
        id: 'c',
        title: 'Ferse',
        rows: 0,
        sections: [
          {
            id: 's',
            title: '',
            todos: [
              {
                id: 't',
                text: '3 Reihen glatt rechts',
                note: 'Farbe A',
                done: false,
                counter: { value: 0, step: 1, unit: 'Reihen', target: 3, countsRows: true },
              },
            ],
          },
        ],
      },
    ],
  })
})

test('Plus zählt hoch, bis das Kapitel fertig ist', async () => {
  render(<ProjectView id="p" />, { wrapper: MemoryRouter })
  const plus = await screen.findByRole('button', { name: 'Plus 1 Reihen' })
  fireEvent.click(plus)
  expect(await screen.findByText('1/3 Reihen')).toBeInTheDocument()
  fireEvent.click(plus)
  await screen.findByText('2/3 Reihen')
  fireEvent.click(plus)
  expect(await screen.findByLabelText('Fertig')).toBeInTheDocument()
  expect(screen.getByText('100 %')).toBeInTheDocument()
  expect(screen.getByText(/Kapitel 1 von 1 · 3 Reihen gesamt/)).toBeInTheDocument()
  expect(screen.getByText('Farbe A')).toBeInTheDocument()
})

test('unbekanntes Projekt', async () => {
  render(<ProjectView id="gibt-es-nicht" />, { wrapper: MemoryRouter })
  expect(await screen.findByText(/gibt es nicht/)).toBeInTheDocument()
})
