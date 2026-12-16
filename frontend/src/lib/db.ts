import type { Project } from '@strickapp/shared/project'
import Dexie, { type EntityTable } from 'dexie'

// Alles liegt zuerst auf dem Gerät; der Sync gleicht später mit dem Backend ab.
export const db = new Dexie('strickapp') as Dexie & { projects: EntityTable<Project, 'id'> }

db.version(1).stores({ projects: 'id, updatedAt' })

export const newId = () => crypto.randomUUID()

// Ändert eine Kopie und speichert sie; Dexie meldet die Änderung an alle useLiveQuery-Ansichten.
export function update(project: Project, mutate: (draft: Project) => void) {
  const draft = structuredClone(project)
  mutate(draft)
  draft.updatedAt = Date.now()
  return db.projects.put(draft)
}
