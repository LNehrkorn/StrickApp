import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../../env'
import type { PdfRepository } from './repository'
import { maxPdfBytes, savePdf } from './service'

// Die PDF gehört zum Projekt und liegt unter seiner (nicht erratbaren) ID.
const id = z.uuid()

export function pdfRoutes(repoFor: (env: Env) => PdfRepository) {
  return new Hono<{ Bindings: Env }>()
    .get('/:id', async (c) => {
      if (!id.safeParse(c.req.param('id')).success) return c.json({ error: 'Ungültige ID' }, 400)
      const body = await repoFor(c.env).get(c.req.param('id'))
      if (!body) return c.json({ error: 'Keine PDF' }, 404)
      return c.body(body, 200, {
        'Content-Type': 'application/pdf',
        'Cache-Control': 'private, max-age=31536000',
      })
    })
    .put('/:id', async (c) => {
      if (!id.safeParse(c.req.param('id')).success) return c.json({ error: 'Ungültige ID' }, 400)
      if (Number(c.req.header('Content-Length')) > maxPdfBytes) return c.json({ error: 'PDF zu groß' }, 413)
      const saved = await savePdf(repoFor(c.env), c.req.param('id'), await c.req.arrayBuffer())
      return saved ? c.body(null, 204) : c.json({ error: 'Keine gültige PDF (höchstens 30 MB)' }, 400)
    })
}
