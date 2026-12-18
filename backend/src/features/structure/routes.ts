import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../../env'
import type { UsageRepository } from './repository'
import { DAILY_LIMIT, type Model, structure } from './service'

const body = z.object({ outline: z.string().min(1).max(60000) })
const today = () => new Date().toISOString().slice(0, 10)

export function structureRoutes(modelFor: (env: Env) => Model, usageFor: (env: Env) => UsageRepository) {
  return new Hono<{ Bindings: Env }>()
    .get('/', async (c) => {
      const used = await usageFor(c.env).count(today())
      return c.json({ left: Math.max(0, DAILY_LIMIT - used), limit: DAILY_LIMIT })
    })
    .post('/', async (c) => {
      const parsed = body.safeParse(await c.req.json().catch(() => null))
      if (!parsed.success) return c.json({ error: 'Ungültige Daten' }, 400)
      const usage = usageFor(c.env)
      const day = today()
      if ((await usage.count(day)) >= DAILY_LIMIT)
        return c.json({ error: 'Heute keine KI mehr', left: 0 }, 429)
      const plan = await structure(modelFor(c.env), parsed.data.outline).catch(() => undefined)
      if (!plan) return c.json({ error: 'KI-Erkennung fehlgeschlagen' }, 502)
      await usage.add(day)
      return c.json({ plan, left: Math.max(0, DAILY_LIMIT - (await usage.count(day))) })
    })
}
