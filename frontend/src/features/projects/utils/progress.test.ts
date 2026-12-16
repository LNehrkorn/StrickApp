import type { Chapter, Project } from '@strickapp/shared/project'
import { expect, test } from 'vitest'
import { count, counterLabel, currentChapter, isChapterDone, toggle } from './progress'

const project = (): Project => ({
  id: 'p',
  title: 'Sailor Slippers',
  createdAt: 0,
  updatedAt: 0,
  rows: 0,
  chapters: [
    {
      id: 'ferse',
      title: 'Ferse',
      rows: 0,
      sections: [
        {
          id: 's1',
          title: '',
          todos: [
            { id: 'anschlag', text: '34 M anschlagen', note: '', done: false },
            {
              id: 'reihen',
              text: '3 Reihen glatt rechts',
              note: '',
              done: false,
              counter: { value: 0, step: 1, unit: 'Reihen', target: 3, countsRows: true },
            },
          ],
        },
      ],
    },
    {
      id: 'schaft',
      title: 'Schuhschaft',
      rows: 0,
      doneAfter: 1,
      sections: [
        { id: 's2', title: 'Aufnehmen', todos: [{ id: 'a', text: '8 M aufnehmen', note: '', done: false }] },
        { id: 's3', title: 'Glatt', todos: [{ id: 'b', text: '16 Reihen', note: '', done: false }] },
      ],
    },
  ],
})

test('Plus zählt ToDo, Kapitel und Projekt hoch und hakt bei Ziel ab', () => {
  let p = project()
  for (let i = 0; i < 3; i++) p = count(p, 'reihen', 1).project
  const todo = p.chapters[0]?.sections[0]?.todos[1]
  expect(todo?.counter?.value).toBe(3)
  expect(todo?.done).toBe(true)
  expect(p.chapters[0]?.rows).toBe(3)
  expect(p.rows).toBe(3)
})

test('Minus geht nicht unter null und nimmt den Haken wieder weg', () => {
  let p = project()
  for (let i = 0; i < 3; i++) p = count(p, 'reihen', 1).project
  p = count(p, 'reihen', -1).project
  expect(p.chapters[0]?.sections[0]?.todos[1]?.done).toBe(false)
  for (let i = 0; i < 5; i++) p = count(p, 'reihen', -1).project
  expect(p.rows).toBe(0)
})

test('meldet das fertige Kapitel und das nächste', () => {
  let p = project()
  p = toggle(p, 'anschlag').project
  p = count(p, 'reihen', 1).project
  p = count(p, 'reihen', 1).project
  const change = count(p, 'reihen', 1)
  expect(change.finished?.title).toBe('Ferse')
  expect(change.next?.title).toBe('Schuhschaft')
  expect(currentChapter(change.project)?.id).toBe('schaft')
  expect(count(change.project, 'reihen', 1).finished).toBeUndefined() // schon fertig, keine zweite Meldung
})

test('Kapitel mit doneAfter ist nach so vielen ToDos fertig', () => {
  const p = toggle(project(), 'a').project
  expect(isChapterDone(p.chapters[1] as Chapter)).toBe(true)
})

test('Kapitel ohne ToDos ist nicht fertig', () => {
  expect(isChapterDone({ id: 'x', title: 'Leer', rows: 0, sections: [] })).toBe(false)
})

test('Rapport-Anzeige', () => {
  const c = { value: 5, step: 1, unit: 'Reihen', target: 12, rapport: 4, countsRows: true }
  expect(counterLabel(c)).toBe('Rapport 2/3 · 1/4 Reihen')
  expect(counterLabel({ ...c, value: 12 })).toBe('3/3 Rapporte fertig')
  expect(counterLabel({ ...c, rapport: undefined, value: 2 })).toBe('2/12 Reihen')
  expect(counterLabel({ ...c, rapport: undefined, target: undefined })).toBe('5 Reihen')
})
