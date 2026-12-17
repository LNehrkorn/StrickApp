import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../../env'
import type { PhotoRepository } from './repository'
import { maxPhotoBytes, savePhoto } from './service'

// Fotos liegen unter ihrer (nicht erratbaren) ID und ändern sich nie, darum lange cachen.
const id = z.uuid()

export function photoRoutes(repoFor: (env: Env) => PhotoRepository) {
  return new Hono<{ Bindings: Env }>()
    .get('/:id', async (c) => {
      if (!id.safeParse(c.req.param('id')).success) return c.json({ error: 'Ungültige ID' }, 400)
      const body = await repoFor(c.env).get(c.req.param('id'))
      if (!body) return c.json({ error: 'Kein Foto' }, 404)
      return c.body(body, 200, {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'private, max-age=31536000, immutable',
      })
    })
    .put('/:id', async (c) => {
      if (!id.safeParse(c.req.param('id')).success) return c.json({ error: 'Ungültige ID' }, 400)
      if (Number(c.req.header('Content-Length')) > maxPhotoBytes)
        return c.json({ error: 'Foto zu groß' }, 413)
      const saved = await savePhoto(repoFor(c.env), c.req.param('id'), await c.req.arrayBuffer())
      return saved ? c.body(null, 204) : c.json({ error: 'Kein gültiges JPEG (höchstens 5 MB)' }, 400)
    })
}
