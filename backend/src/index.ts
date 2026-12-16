import { Hono } from 'hono'
import type { Env } from './env'
import { r2Repository } from './features/pdfs/repository'
import { pdfRoutes } from './features/pdfs/routes'
import { d1Repository } from './features/sync/repository'
import { syncRoutes } from './features/sync/routes'

const app = new Hono<{ Bindings: Env }>().basePath('/api')

app.get('/health', (c) => c.json({ ok: true }))
app.route(
  '/sync',
  syncRoutes((env) => d1Repository(env.DB)),
)
app.route(
  '/pdfs',
  pdfRoutes((env) => r2Repository(env.PDFS)),
)

export default app
