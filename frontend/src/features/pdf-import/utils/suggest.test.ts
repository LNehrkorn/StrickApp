import { describe, expect, it } from 'vitest'
import type { Line } from './lines'
import { guessTitle, suggest, textLines } from './suggest'
import { arrangeVariants } from './variants'

// Eine erfundene Mini-Anleitung: je Zeile [Text, Seite, x, y, Schriftgröße].
const raw: [string, number, number, number, number][] = [
  ['MEIN KLEINER SCHAL', 1, 60, 700, 28],
  ['INFOS', 2, 60, 780, 20],
  ['Größen: S (M) L', 2, 60, 750, 10],
  ['ANLEITUNG', 2, 60, 700, 20],
  ['RAND', 2, 60, 670, 13],
  ['Schlage 20 (22) 24 M an. Stricke glatt rechts', 2, 60, 640, 10],
  ['wie folgt:', 2, 60, 627, 10],
  ['Reihe 1 (Hin-R): Alle M re.', 2, 77, 600, 10],
  ['Reihe 2 (Rück-R): Alle M li.', 2, 77, 587, 10],
  ['Stricke Reihe 1 und 2 insgesamt 3 Mal. Es sollten nun', 2, 60, 560, 10],
  ['6 Reihen gestrickt sein.', 2, 60, 547, 10],
  ['Bildbeschriftung', 2, 300, 500, 7],
  ['Teil rechts:', 2, 330, 450, 10],
  ['Reihe 1 (Hin-R): 2 re, Zun.', 2, 330, 423, 10],
  ['Teil links:', 2, 60, 450, 10],
  ['Reihe 1 (Hin-R): Zun, 2 re.', 2, 60, 423, 10],
  ['2', 2, 290, 30, 12],
]
const lines: Line[] = raw.map(([text, page, x, y, size]) => ({ text, page, x, y, size }))

describe('Vorschlag aus der PDF', () => {
  const clean = textLines(lines)

  it('findet den Titel', () => {
    expect(guessTitle(lines)).toBe('Mein Kleiner Schal')
  })

  it('macht aus der Anleitung Kapitel, ToDos, Zähler und Kontrollpunkte', () => {
    const chapters = suggest(arrangeVariants(clean), { count: 3, index: 1 })
    expect(chapters.map((c) => [c.title, c.selected])).toEqual([
      ['Infos', false],
      ['Rand', true],
    ])
    const [main, left, right] = chapters[1].sections
    expect(main.todos.map((t) => [t.text, t.counter?.target])).toEqual([
      ['Schlage 22 M an.', undefined],
      ['Stricke Reihe 1 und 2 insgesamt 3 Mal.', 6],
      ['Kontrolle: Es sollten nun 6 Reihen gestrickt sein.', undefined],
    ])
    expect(main.todos[1].note).toBe(
      'Stricke glatt rechts\nReihe 1 (Hin-R): Alle M re.\nReihe 2 (Rück-R): Alle M li.',
    )
    // Spalten werden Unterkapitel, links zuerst.
    expect([left.title, left.todos[0].note]).toEqual(['Teil links', 'Reihe 1 (Hin-R): Zun, 2 re.'])
    expect([right.title, right.todos[0].note]).toEqual(['Teil rechts', 'Reihe 1 (Hin-R): 2 re, Zun.'])
  })

  it('verliert ohne Überschriften keinen Text', () => {
    const plain: Line[] = [
      ['Einfacher Schal', 1, 60, 750, 20],
      ['Schlage 20 M an.', 1, 60, 700, 10],
      ['Stricke 10 Reihen glatt rechts.', 1, 60, 680, 10],
    ].map(([text, page, x, y, size]) => ({ text, page, x, y, size }) as Line)
    const [only] = suggest(plain)
    expect([only.title, only.selected, only.sections[0].todos.length]).toEqual(['Anleitung', true, 2])
  })
})
