import { expect, test } from 'vitest'
import type { PdfRepository } from './repository'
import { pdfRoutes } from './routes'

function memoryRepo(): PdfRepository {
  const files = new Map<string, ArrayBuffer>()
  return {
    get: async (id) => {
      const pdf = files.get(id)
      return pdf && (new Response(pdf).body ?? undefined)
    },
    put: async (id, pdf) => void files.set(id, pdf),
  }
}

const id = '6f1c2b8e-4c7a-4e0b-9a51-3d2f0c9b7e11'
const repo = memoryRepo()
const routes = pdfRoutes(() => repo)

test('speichert eine PDF und liefert sie wieder aus', async () => {
  const put = await routes.request(`/${id}`, { method: 'PUT', body: '%PDF-1.7 Inhalt' })
  expect(put.status).toBe(204)
  const get = await routes.request(`/${id}`)
  expect(get.headers.get('Content-Type')).toBe('application/pdf')
  expect(await get.text()).toBe('%PDF-1.7 Inhalt')
})

test('lehnt fremde Dateien und ungültige IDs ab', async () => {
  expect((await routes.request(`/${id}`, { method: 'PUT', body: '<html>' })).status).toBe(400)
  expect((await routes.request('/../geheim', { method: 'PUT', body: '%PDF-1' })).status).toBe(400)
  expect((await routes.request('/abc', { method: 'GET' })).status).toBe(400)
  expect((await routes.request(`/${crypto.randomUUID()}`)).status).toBe(404)
})
