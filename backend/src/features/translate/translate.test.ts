import { expect, test } from 'vitest'
import { translateRoutes } from './routes'
import { parseLines } from './service'

test('liest das Array auch mit Text drumherum', () => {
  expect(parseLines('Hier: ["2 re", "2 li"] fertig', 2)).toEqual(['2 re', '2 li'])
  expect(parseLines({ response: ['a'] }, 1)).toEqual(['a'])
  expect(parseLines('["nur eine"]', 2)).toBeUndefined()
  expect(parseLines('kein json', 1)).toBeUndefined()
})

test('Route übersetzt und lehnt kaputte Daten ab', async () => {
  const app = translateRoutes(() => async () => '["2 re, 2 li"]')
  const post = (body: unknown) => app.request('/', { method: 'POST', body: JSON.stringify(body) })
  expect(await (await post({ lines: ['K2, P2'] })).json()).toEqual({ lines: ['2 re, 2 li'] })
  expect((await post({ lines: [] })).status).toBe(400)
  const broken = translateRoutes(() => async () => 'Entschuldigung')
  expect((await broken.request('/', { method: 'POST', body: '{"lines":["K2"]}' })).status).toBe(502)
})
