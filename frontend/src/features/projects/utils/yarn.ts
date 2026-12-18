import type { Yarn } from '@strickapp/shared/project'

export const skeinLabel = (n: number) => `${n.toLocaleString('de-DE')} Knäuel` // Mehrzahl ist auch „Knäuel“

// Rechnet den bisherigen Verbrauch auf 100 % hoch; unter 10 % Fortschritt ist das noch zu ungenau.
export function yarnForecast(yarn: Yarn, progress: number) {
  const left = Math.max(0, yarn.skeins - yarn.used)
  if (progress < 10 || yarn.used === 0) return { left }
  const needed = Math.ceil(((yarn.used * 100) / progress) * 2) / 2 // auf halbe Knäuel aufrunden
  return { left, needed, enough: needed <= yarn.skeins }
}
