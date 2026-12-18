import type { Project } from '@strickapp/shared/project'
import type { StashYarn } from '@strickapp/shared/stash'
import type { Technique } from '@strickapp/shared/technique'
import Dexie, { type EntityTable } from 'dexie'

// Alles liegt zuerst auf dem Gerät; der Sync gleicht später mit dem Backend ab.
// Die PDF eines Projekts; `uploaded` ist falsch, bis sie im Backend liegt.
export type PdfFile = { id: string; data: Blob; uploaded: boolean }
// Ein Foto als verkleinertes JPEG; gleiches Prinzip wie bei den PDFs.
export type PhotoFile = PdfFile

export const db = new Dexie('strickapp') as Dexie & {
  projects: EntityTable<Project, 'id'>
  pdfs: EntityTable<PdfFile, 'id'>
  photos: EntityTable<PhotoFile, 'id'>
  techniques: EntityTable<Technique, 'id'>
  stash: EntityTable<StashYarn, 'id'>
}

db.version(1).stores({ projects: 'id, updatedAt' })
db.version(2).stores({ pdfs: 'id' })
db.version(3).stores({ photos: 'id' })
db.version(4).stores({ techniques: 'id, updatedAt' })
db.version(5).stores({ stash: 'id, updatedAt' })

export const newId = () => crypto.randomUUID()

// Ändert eine Kopie und speichert sie; Dexie meldet die Änderung an alle useLiveQuery-Ansichten.
export function update(project: Project, mutate: (draft: Project) => void) {
  const draft = structuredClone(project)
  mutate(draft)
  draft.updatedAt = Date.now()
  return db.projects.put(draft)
}
