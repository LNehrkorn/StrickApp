import { describe, expect, it } from 'vitest'
import { applyPlan, outline } from './ai'
import { finish, type Skeleton } from './suggest'

const chapters: Skeleton[] = [
  {
    title: 'Anleitung',
    selected: true,
    parts: [
      { title: 'Linker Fuß', texts: ['Schlage 20 (22) M an.', 'Stricke 10 (12) Reihen.'] },
      { title: 'Rechter Fuß', texts: ['Wie den linken Fuß stricken.'] },
    ],
  },
  { title: 'Material', selected: true, parts: [{ title: '', texts: ['Garn: 100 (150) g'] }] },
]

describe('outline', () => {
  it('nummeriert alle Absätze und gibt den Anfang mit', () => {
    expect(outline('Größen: S (M)', chapters)).toBe(
      'ANFANG DER ANLEITUNG:\nGrößen: S (M)\n\nABSÄTZE:\n# Anleitung\n## Linker Fuß\n[1] Schlage 20 (22) M an.\n[2] Stricke 10 (12) Reihen.\n## Rechter Fuß\n[3] Wie den linken Fuß stricken.\n# Material\n[4] Garn: 100 (150) g',
    )
  })
})

describe('applyPlan', () => {
  const plan = applyPlan(chapters, {
    chapters: [
      { title: 'Info', knit: false, sections: [{ title: '', steps: [4] }] },
      {
        title: 'Socke',
        knit: true,
        sections: [
          { title: 'Links', steps: [1, 1, 99] },
          { title: 'Rechts', steps: [3] },
        ],
      },
    ],
  })

  it('baut Kapitel und Abschnitte nach dem Plan und verliert keinen Absatz', () => {
    expect(plan.map((c) => [c.title, c.selected, c.parts.map((p) => [p.title, p.texts.length])])).toEqual([
      ['Info', false, [['', 1]]],
      [
        'Socke',
        true,
        [
          ['Links', 1],
          ['Rechts', 1],
        ],
      ],
      ['Weitere Hinweise', false, [['Linker Fuß', 1]]],
    ])
  })

  it('setzt danach die gewählte Größe ein', () => {
    const [, socke] = finish(plan, { count: 2, index: 1 })
    expect(socke.sections[0].todos[0].text).toBe('Schlage 22 M an.')
  })
})
