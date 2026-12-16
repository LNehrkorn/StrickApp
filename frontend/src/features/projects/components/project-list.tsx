import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { db, newId } from '@/lib/db'
import { isChapterDone, rowsLabel } from '../utils/progress'
import { TitleForm } from './forms'

export function ProjectList() {
  const projects = useLiveQuery(() => db.projects.orderBy('updatedAt').reverse().toArray())
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  const create = async (title: string) => {
    const now = Date.now()
    const id = await db.projects.add({
      id: newId(),
      title,
      createdAt: now,
      updatedAt: now,
      rows: 0,
      chapters: [],
    })
    navigate(`/p/${id}`)
  }

  if (projects === undefined) return null
  return (
    <div className="grid gap-4">
      {projects.length === 0 ? (
        <p className="text-muted-foreground">Noch keine Projekte. Leg dein erstes Strickprojekt an.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                to={`/p/${p.id}`}
                className="block rounded-2xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="block truncate text-lg font-semibold">{p.title}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {p.chapters.filter(isChapterDone).length}/{p.chapters.length} Kapitel · {rowsLabel(p.rows)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Button size="lg" className="justify-self-start" onClick={() => setCreating(true)}>
        <Plus aria-hidden /> Neues Projekt
      </Button>
      {creating && (
        <TitleForm heading="Neues Projekt" label="Name" onSave={create} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}
