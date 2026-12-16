import { Hono } from 'hono'
import type { Env } from './env'
import { d1Repository } from './features/sync/repository'
import { syncRoutes } from './features/sync/routes'

const app = new Hono<{ Bindings: Env }>().basePath('/api')

app.get('/health', (c) => c.json({ ok: true }))
app.route(
  '/sync',
  syncRoutes((env) => d1Repository(env.DB)),
)

export default app
