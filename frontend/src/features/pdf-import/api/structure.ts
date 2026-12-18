import { applyPlan, outline, type Plan } from '../utils/ai'
import type { DraftChapter } from '../utils/suggest'

export type AiQuota = { left: number; limit: number }

// Ohne Internet oder bei Fehlern gibt es keine Anzeige; dann liest die App wie bisher.
export async function aiQuota(): Promise<AiQuota | undefined> {
  const res = await fetch('/api/structure').catch(() => undefined)
  return res?.ok ? res.json() : undefined
}

export async function structureWithAi(chapters: DraftChapter[]) {
  const res = await fetch('/api/structure', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ outline: outline(chapters).slice(0, 60000) }),
  })
  if (!res.ok) throw new Error(`KI-Erkennung fehlgeschlagen (${res.status})`)
  const { plan } = (await res.json()) as { plan: Plan }
  return applyPlan(chapters, plan)
}
