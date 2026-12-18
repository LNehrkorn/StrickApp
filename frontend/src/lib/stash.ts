import type { Project } from '@strickapp/shared/project'

// Wie viele Knäuel eines Vorrat-Garns in Projekten verstrickt sind; geteilt von „Mein Garn“ und dem Garn-Tracker.
export const usedOf = (stashId: string, projects: Project[]) =>
  projects.reduce((sum, p) => sum + (!p.deleted && p.yarn?.stashId === stashId ? p.yarn.used : 0), 0)
