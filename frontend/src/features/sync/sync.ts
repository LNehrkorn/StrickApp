import type { SyncResponse } from '@strickapp/shared/sync'
import { db } from '@/lib/db'

// Was dieses Gerät schon abgeglichen hat: Serverzeit für Neues vom Server, Gerätezeit für eigene Änderungen.
// „v2“: Geräte, die vorher einen eigenen Code hatten, laden einmal alles in den gemeinsamen Bereich.
const keys = { since: 'syncSince.v2', pushed: 'syncPushed.v2' }

// shortcut: ein gemeinsamer Code für alle Geräte, damit es ohne Eingabe überall klappt; wer die App-Adresse
// kennt, kann mitlesen. Eigene Codes oder Login einbauen, sobald eine zweite Person die App nutzt.
export const SYNC_CODE = 'FP4Q7-49FRU-HYXZW-YNSHD'

export async function syncNow() {
  const startedAt = Date.now()
  const pushed = Number(localStorage.getItem(keys.pushed) ?? 0)
  const since = Number(localStorage.getItem(keys.since) ?? 0)
  const projects = await db.projects.where('updatedAt').above(pushed).toArray()
  const techniques = await db.techniques.where('updatedAt').above(pushed).toArray()
  const yarns = await db.stash.where('updatedAt').above(pushed).toArray()
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${SYNC_CODE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ since, projects, techniques, yarns }),
  })
  if (!res.ok) throw new Error(`Sync fehlgeschlagen (${res.status})`)
  const remote = (await res.json()) as SyncResponse
  await db.transaction('rw', db.projects, db.techniques, db.stash, async () => {
    // Pro Eintrag gewinnt die neueste Änderung.
    for (const p of remote.projects) {
      const local = await db.projects.get(p.id)
      if (!local || p.updatedAt > local.updatedAt) await db.projects.put(p)
    }
    for (const t of remote.techniques ?? []) {
      const local = await db.techniques.get(t.id)
      if (!local || t.updatedAt > local.updatedAt) await db.techniques.put(t)
    }
    for (const y of remote.yarns ?? []) {
      const local = await db.stash.get(y.id)
      if (!local || y.updatedAt > local.updatedAt) await db.stash.put(y)
    }
  })
  const { now } = remote
  localStorage.setItem(keys.since, String(now))
  localStorage.setItem(keys.pushed, String(startedAt))
}

let timer: ReturnType<typeof setTimeout> | undefined

// Kurz nach jeder Änderung, beim Öffnen und wenn das Netz zurück ist. Offline bleibt einfach alles lokal.
function schedule(delay = 1500) {
  clearTimeout(timer)
  timer = setTimeout(() => syncNow().catch(() => {}), delay)
}

export function startSync() {
  db.projects.hook('creating', () => schedule())
  db.projects.hook('updating', () => schedule())
  db.techniques.hook('creating', () => schedule())
  db.techniques.hook('updating', () => schedule())
  db.stash.hook('creating', () => schedule())
  db.stash.hook('updating', () => schedule())
  window.addEventListener('online', () => schedule(0))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && schedule(0))
  schedule(0)
}
