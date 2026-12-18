import { expect, test } from 'vitest'
import type { DraftChapter } from './suggest'
import { isEnglish, translateChapters } from './translate'

const todo = (text: string, note = '') => ({ id: text, text, note, done: false })
const chapter = (todos: ReturnType<typeof todo>[]): DraftChapter => ({
  id: 'c',
  title: 'Cuff',
  rows: 0,
  selected: true,
  text: '',
  sections: [{ id: 's', title: '', todos }],
})

test('erkennt englische Anleitungen', () => {
  expect(
    isEnglish([chapter([todo('Cast on 88 sts.'), todo('*K2, P2* to end of round, repeat the rows')])]),
  ).toBe(true)
  expect(isEnglish([chapter([todo('Schlage 88 Maschen an und stricke die Runden bis 5 cm')])])).toBe(false)
})

test('übersetzt in Paketen, behält Kontrolle-Schild und Original', async () => {
  const calls: string[][] = []
  const fake = async (lines: string[]) => {
    calls.push(lines)
    return lines.map((l) => `DE ${l}`)
  }
  const [c] = await translateChapters(
    [chapter([todo('Kontrolle: 88 sts'), todo('K2, P2', 'tight')])],
    fake,
    2,
  )
  expect(calls).toHaveLength(2) // 4 Felder in Paketen zu 2
  expect(c?.title).toBe('DE Cuff')
  expect(c?.sections[0]?.todos[0]).toMatchObject({ text: 'Kontrolle: DE 88 sts', note: 'Original: 88 sts' })
  expect(c?.sections[0]?.todos[1]).toMatchObject({ text: 'DE K2, P2', note: 'DE tight\nOriginal: K2, P2' })
})
