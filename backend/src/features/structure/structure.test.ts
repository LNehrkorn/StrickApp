import { expect, test } from 'vitest'
import type { UsageRepository } from './repository'
import { structureRoutes } from './routes'
import { DAILY_LIMIT, parsePlan } from './service'

const json = '{"chapters":[{"title":"Ärmel","knit":true,"steps":[1,2]}],"rows":{"2":16}}'

test('liest den Plan aus Text, Chat- und Responses-Antworten', () => {
  const want = { chapters: [{ title: 'Ärmel', knit: true, steps: [1, 2] }], rows: { '2': 16 } }
  expect(parsePlan(`Hier: ${json}`)).toEqual(want)
  expect(parsePlan({ choices: [{ message: { content: json } }] })).toEqual(want)
  expect(
    parsePlan({
      output: [
        { type: 'reasoning', content: [{ text: 'Ich denke {nach}' }] },
        { type: 'message', content: [{ text: json }] },
      ],
    }),
  ).toEqual(want)
  expect(parsePlan('{"chapters":"kaputt"}')).toBeUndefined()
  const sided = '{"chapters":[{"title":"Fuß","knit":true,"sections":[{"title":"Links","steps":[1]}]}]}'
  expect(parsePlan(sided)?.chapters[0].sections).toEqual([{ title: 'Links', steps: [1] }])
})

test('zählt nur gelungene Läufe und stoppt am Tageslimit', async () => {
  let used = 0
  const usage: UsageRepository = { count: async () => used, add: async () => void used++ }
  const ok = structureRoutes(
    () => async () => json,
    () => usage,
  )
  const post = (app: typeof ok) =>
    app.request('/', { method: 'POST', body: JSON.stringify({ outline: '[1] Stricke' }) })

  expect(await (await ok.request('/')).json()).toEqual({ left: DAILY_LIMIT, limit: DAILY_LIMIT })
  const res = await post(ok)
  expect(((await res.json()) as { left: number }).left).toBe(DAILY_LIMIT - 1)

  const broken = structureRoutes(
    () => async () => 'Entschuldigung',
    () => usage,
  )
  expect((await post(broken)).status).toBe(502)
  expect(used).toBe(1)

  used = DAILY_LIMIT
  expect((await post(ok)).status).toBe(429)
  expect((await ok.request('/', { method: 'POST', body: '{}' })).status).toBe(400)
})
