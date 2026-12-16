import type { Project } from '@strickapp/shared/project'
import Dexie, { type EntityTable } from 'dexie'

// Alles liegt zuerst auf dem Gerät; der Sync gleicht später mit dem Backend ab.
export const db = new Dexie('strickapp') as Dexie & { projects: EntityTable<Project, 'id'> }

db.version(1).stores({ projects: 'id, createdAt' })
