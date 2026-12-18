import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../../env'
import { type Model, translate } from './service'

// Höchstens 40 Zeilen pro Anfrage, damit die Antwort des Modells nicht abgeschnitten wird.
const body = z.object({ lines: z.array(z.string().max(2000)).min(1).max(40) })

export function translateRoutes(modelFor: (env: Env) => Model) {
  return new Hono<{ Bindings: Env }>().post('/', async (c) => {
    const parsed = body.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) return c.json({ error: 'Ungültige Daten' }, 400)
    const lines = await translate(modelFor(c.env), parsed.data.lines).catch(() => undefined)
    return lines ? c.json({ lines }) : c.json({ error: 'Übersetzung fehlgeschlagen' }, 502)
  })
}
