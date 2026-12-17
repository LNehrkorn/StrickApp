import { expect, test } from 'vitest'
import type { PhotoRepository } from './repository'
import { photoRoutes } from './routes'

const files = new Map<string, ArrayBuffer>()
const repo: PhotoRepository = {
  get: async (id) => {
    const photo = files.get(id)
    return photo && (new Response(photo).body ?? undefined)
  },
  put: async (id, photo) => void files.set(id, photo),
}
const routes = photoRoutes(() => repo)
const id = crypto.randomUUID()
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

test('speichert ein JPEG und liefert es wieder aus', async () => {
  expect((await routes.request(`/${id}`, { method: 'PUT', body: jpeg })).status).toBe(204)
  const get = await routes.request(`/${id}`)
  expect(get.headers.get('Content-Type')).toBe('image/jpeg')
  expect(new Uint8Array(await get.arrayBuffer())).toEqual(jpeg)
})

test('lehnt andere Dateien und ungültige IDs ab', async () => {
  expect((await routes.request(`/${id}`, { method: 'PUT', body: '%PDF-1' })).status).toBe(400)
  expect((await routes.request('/abc', { method: 'PUT', body: jpeg })).status).toBe(400)
  expect((await routes.request(`/${crypto.randomUUID()}`)).status).toBe(404)
})
