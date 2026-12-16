import { useLiveQuery } from 'dexie-react-hooks'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { db } from '@/lib/db'

export function ProjectList() {
  const projects = useLiveQuery(() => db.projects.orderBy('createdAt').reverse().toArray())

  if (projects === undefined) return null
  if (projects.length === 0) {
    return <p className="text-muted-foreground">Noch keine Projekte. Leg dein erstes Strickprojekt an.</p>
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {projects.map((p) => (
        <li key={p.id}>
          <Card>
            <CardHeader>
              <CardTitle>{p.title}</CardTitle>
            </CardHeader>
          </Card>
        </li>
      ))}
    </ul>
  )
}
