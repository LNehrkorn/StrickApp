import { Hono } from 'hono'
import type { Env } from './env'
import { r2Repository } from './features/pdfs/repository'
import { pdfRoutes } from './features/pdfs/routes'
import { r2Repository as r2Photos } from './features/photos/repository'
import { photoRoutes } from './features/photos/routes'
import { d1Usage } from './features/structure/repository'
import { structureRoutes } from './features/structure/routes'
import { d1Repository } from './features/sync/repository'
import { syncRoutes } from './features/sync/routes'
import { translateRoutes } from './features/translate/routes'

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
app.route(
  '/photos',
  photoRoutes((env) => r2Photos(env.PDFS)),
)
app.route(
  '/translate',
  translateRoutes((env) => async (messages) => {
    const result = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages,
      max_tokens: 4096,
    })
    return (result as { response?: unknown }).response
  }),
)
app.route(
  '/structure',
  structureRoutes(
    (env) => async (system, user) =>
      env.AI.run(
        '@cf/openai/gpt-oss-120b' as never,
        {
          input: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          reasoning: { effort: 'medium' },
        } as never,
      ),
    (env) => d1Usage(env.DB),
  ),
)

export default app
