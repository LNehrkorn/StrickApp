import type { Technique } from '@strickapp/shared/technique'
import { db, newId } from '@/lib/db'

export function createTechnique(title: string, note = '') {
  const now = Date.now()
  const technique: Technique = { id: newId(), title, note, createdAt: now, updatedAt: now }
  db.techniques.put(technique)
  return technique
}

// Liest frisch aus der Datenbank, weil Fotos erst nach dem Verkleinern dazukommen.
export async function changeTechnique(id: string, mutate: (t: Technique) => void) {
  const fresh = await db.techniques.get(id)
  if (!fresh) return
  mutate(fresh)
  fresh.updatedAt = Date.now()
  await db.techniques.put(fresh)
}
