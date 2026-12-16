import { syncCodeSchema, syncRequestSchema } from '@strickapp/shared/sync'
import { Hono } from 'hono'
import type { Env } from '../../env'
import type { SyncRepository } from './repository'
import { sync } from './service'

// Nur der Hash des Codes landet in der Datenbank.
async function spaceOf(code: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function syncRoutes(repoFor: (env: Env) => SyncRepository) {
  return new Hono<{ Bindings: Env }>().post('/', async (c) => {
    const code = syncCodeSchema.safeParse(c.req.header('Authorization')?.replace(/^Bearer /, ''))
    if (!code.success) return c.json({ error: 'Sync-Code fehlt oder ist ungültig' }, 401)
    const body = syncRequestSchema.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: 'Ungültige Daten' }, 400)
    return c.json(await sync(repoFor(c.env), await spaceOf(code.data), body.data))
  })
}
