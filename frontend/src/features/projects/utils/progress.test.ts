import type { Chapter, Project, Section } from '@strickapp/shared/project'
import { expect, test } from 'vitest'
import {
  chapterProgress,
  count,
  counterLabel,
  currentChapter,
  duplicate,
  editCounter,
  isChapterDone,
  isSectionDone,
  projectProgress,
  rowGoal,
  sidesOf,
  toggle,
} from './progress'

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

test('Zähler-Anzeige', () => {
  const c = { value: 2, step: 1, unit: 'Reihen', target: 12, countsRows: true }
  expect(counterLabel(c)).toBe('2/12 Reihen')
  expect(counterLabel({ ...c, target: undefined })).toBe('2 Reihen')
})

const firstSection = (p: Project) => p.chapters[0]?.sections[0] as Section

test('Gesamtfortschritt und fertige Abschnitte', () => {
  let p = project()
  expect(projectProgress(p)).toBe(0)
  expect(isSectionDone(firstSection(p))).toBe(false)
  p = toggle(p, 'anschlag').project
  // Ferse braucht 2 ToDos, Schuhschaft nur 1 (doneAfter): 1 von 3
  expect(projectProgress(p)).toBe(33)
  for (let i = 0; i < 3; i++) p = count(p, 'reihen', 1).project
  expect(isSectionDone(firstSection(p))).toBe(true)
  expect(projectProgress({ ...p, chapters: [] })).toBe(0)
  expect(chapterProgress(p.chapters[0] as Chapter)).toBe(100)
})

test('Zähler direkt setzen: Reihen laufen um die Differenz mit, Ziel erreicht hakt ab', () => {
  const { project: p, finished } = editCounter(project(), 'reihen', () => ({ value: 5 }))
  expect(p.rows).toBe(5)
  expect(p.chapters[0].rows).toBe(5)
  expect(p.chapters[0].sections[0].todos[1].done).toBe(true)
  const back = editCounter(p, 'reihen', () => ({ value: 1, target: 4 })).project
  expect(back.rows).toBe(1)
  expect(back.chapters[0].sections[0].todos[1].done).toBe(false)
  expect(finished).toBeUndefined()
})

test('Seiten: wiederholte Links/Rechts-Unterabschnitte ergeben genau zwei Seiten', () => {
  const p = project()
  const s = (id: string, title: string): Section => ({ id, title, todos: [] })
  p.chapters[0].sections = [
    s('a', 'Linker Fuß'),
    s('b', 'Rechter Fuß'),
    s('c', ''),
    s('d', 'Linker Fuß'),
    s('e', 'Rechter Fuß'),
  ]
  expect(sidesOf(p)).toEqual(['Linker Fuß', 'Rechter Fuß'])
  p.chapters[0].sections = [s('a', 'Linke Hälfte'), s('b', 'Rechte Hälfte')]
  expect(sidesOf(p)).toEqual(['Linke Hälfte', 'Rechte Hälfte'])
  p.chapters[0].sections = [s('a', 'Bündchen')]
  expect(sidesOf(p)).toEqual([]) // „Aufnehmen“/„Glatt“ im Kapitel danach sind normale Abschnitte
})

test('Abhaken füllt den Zähler bis zum Ziel und zählt die Reihen mit', () => {
  const { project: p } = toggle(project(), 'reihen')
  const todo = p.chapters[0].sections[0].todos[1]
  expect(todo.done).toBe(true)
  expect(todo.counter?.value).toBe(3)
  expect(p.rows).toBe(3)
  expect(p.chapters[0].rows).toBe(3)
})

test('Reihen-Ziel: geschafft und offen', () => {
  const todos = project().chapters[0].sections[0].todos
  expect(rowGoal(todos)).toEqual({ done: 0, total: 3 })
  expect(rowGoal(toggle(project(), 'reihen').project.chapters[0].sections[0].todos)).toEqual({
    done: 3,
    total: 3,
  })
})

test('Duplizieren: neue IDs, alles zurück auf null, Original unverändert', () => {
  let n = 0
  const original = toggle(project(), 'reihen').project
  const copy = duplicate(original, () => `neu${n++}`)
  expect(copy.id).not.toBe(original.id)
  expect(copy.rows).toBe(0)
  const todo = copy.chapters[0].sections[0].todos[1]
  expect(todo.done).toBe(false)
  expect(todo.counter?.value).toBe(0)
  expect(todo.id).not.toBe('reihen')
  expect(original.chapters[0].sections[0].todos[1].done).toBe(true)
})
