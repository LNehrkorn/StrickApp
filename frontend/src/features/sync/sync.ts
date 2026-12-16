import type { SyncResponse } from '@strickapp/shared/sync'
import { db } from '@/lib/db'

// Was dieses Gerät schon abgeglichen hat: Serverzeit für Neues vom Server, Gerätezeit für eigene Änderungen.
const keys = { code: 'syncCode', since: 'syncSince', pushed: 'syncPushed' }

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function syncCode() {
  let code = localStorage.getItem(keys.code)
  if (!code) {
    const chars = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => ALPHABET[b % 32])
    code = chars.join('').match(/.{5}/g)?.join('-') ?? ''
    localStorage.setItem(keys.code, code)
  }
  return code
}

// Neuer Code = neu anfangen: alles Eigene hochladen und alles vom Server holen.
export function setSyncCode(code: string) {
  localStorage.setItem(keys.code, code.trim().toUpperCase())
  localStorage.removeItem(keys.since)
  localStorage.removeItem(keys.pushed)
}

export async function syncNow() {
  const startedAt = Date.now()
  const pushed = Number(localStorage.getItem(keys.pushed) ?? 0)
  const since = Number(localStorage.getItem(keys.since) ?? 0)
  const projects = await db.projects.where('updatedAt').above(pushed).toArray()
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${syncCode()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ since, projects }),
  })
  if (!res.ok) throw new Error(`Sync fehlgeschlagen (${res.status})`)
  const { now, projects: remote } = (await res.json()) as SyncResponse
  await db.transaction('rw', db.projects, async () => {
    for (const p of remote) {
      const local = await db.projects.get(p.id)
      if (!local || p.updatedAt > local.updatedAt) await db.projects.put(p)
    }
  })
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
  window.addEventListener('online', () => schedule(0))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && schedule(0))
  schedule(0)
}
