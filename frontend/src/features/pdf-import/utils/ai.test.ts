import { describe, expect, it } from 'vitest'
import { applyPlan, outline, unsure } from './ai'
import type { DraftChapter } from './suggest'

const todo = (text: string, target?: number) => ({
  id: text,
  text,
  note: '',
  done: false,
  ...(target && { counter: { value: 0, step: 1, unit: 'Reihen', target, countsRows: true } }),
})

const chapters: DraftChapter[] = [
  {
    id: 'a',
    title: 'Anleitung',
    rows: 0,
    selected: true,
    text: 'A',
    sections: [
      { id: 's1', title: 'Linker Fuß', todos: [todo('Anschlag'), todo('Bündchen', 10)] },
      { id: 's2', title: 'Rechter Fuß', todos: [todo('Runden stricken')] },
    ],
  },
  {
    id: 'b',
    title: 'Material',
    rows: 0,
    selected: true,
    text: 'B',
    sections: [{ id: 's3', title: '', todos: [todo('Garn')] }],
  },
]

describe('outline', () => {
  it('nummeriert alle Schritte mit Reihenzahl', () => {
    expect(outline(chapters)).toBe(
      '# Anleitung\n## Linker Fuß\n[1] Anschlag\n[2] (10 Reihen) Bündchen\n## Rechter Fuß\n[3] Runden stricken\n# Material\n[4] Garn',
    )
  })
})

describe('applyPlan', () => {
  const result = applyPlan(chapters, {
    chapters: [
      { title: 'Info', knit: false, steps: [4] },
      { title: 'Socke', knit: true, steps: [2, 3, 2, 99] },
    ],
    rows: { '2': 0, '3': 24 },
  })

  it('baut die Kapitel nach dem Plan und behält die Unterkapitel', () => {
    expect(result.map((c) => [c.title, c.selected, c.sections.map((s) => s.title)])).toEqual([
      ['Info', false, ['']],
      ['Socke', true, ['Linker Fuß', 'Rechter Fuß']],
      ['Weitere Hinweise', false, ['Linker Fuß']],
    ])
  })

  it('korrigiert Zähler und erkennt Runden', () => {
    const [bund, runden] = result[1].sections.flatMap((s) => s.todos)
    expect(bund.counter).toBeUndefined()
    expect(runden.counter).toMatchObject({ target: 24, unit: 'Runden', value: 0 })
  })

  it('verliert keinen Schritt', () => {
    expect(result.flatMap((c) => c.sections.flatMap((s) => s.todos.map((t) => t.text))).sort()).toEqual([
      'Anschlag',
      'Bündchen',
      'Garn',
      'Runden stricken',
    ])
  })
})

describe('unsure', () => {
  const knit = (todos: ReturnType<typeof todo>[]): DraftChapter => ({
    id: 'k',
    title: 'Teil',
    rows: 0,
    selected: true,
    text: '',
    sections: [{ id: 's', title: '', todos }],
  })

  it('vertraut einem Ergebnis mit Kapiteln und Zählern', () => {
    expect(unsure([knit([todo('a', 10)]), knit([todo('b')])])).toBe(false)
  })

  it('zweifelt bei nur einem Kapitel, ohne Zähler, zu vielen oder zu langen Schritten', () => {
    expect(unsure([knit([todo('a', 10)])])).toBe(true)
    expect(unsure([knit([todo('a')]), knit([todo('b')])])).toBe(true)
    expect(unsure([knit(Array.from({ length: 21 }, (_, i) => todo(`s${i}`, 4))), knit([])])).toBe(true)
    expect(unsure([knit([todo('wort '.repeat(201), 4)]), knit([])])).toBe(true)
  })
})
