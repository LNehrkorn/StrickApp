// Tageszähler der KI-Erkennung in D1.
export type UsageRepository = {
  count(day: string): Promise<number>
  add(day: string): Promise<void>
}

export function d1Usage(db: D1Database): UsageRepository {
  return {
    async count(day) {
      const row = await db
        .prepare('SELECT count FROM ai_usage WHERE day = ?')
        .bind(day)
        .first<{ count: number }>()
      return row?.count ?? 0
    },
    async add(day) {
      await db
        .prepare(
          'INSERT INTO ai_usage (day, count) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET count = count + 1',
        )
        .bind(day)
        .run()
    },
  }
}
