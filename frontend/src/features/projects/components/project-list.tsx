import type { Project } from '@strickapp/shared/project'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, CircleCheck, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Stitches } from '@/components/stitches'
import { Button } from '@/components/ui/button'
import { YarnIcon } from '@/components/yarn-icon'
import { db, newId } from '@/lib/db'
import { currentChapter, isChapterDone, rowsLabel } from '../utils/progress'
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
  const finished = (p: Project) => p.chapters.length > 0 && !currentChapter(p)
  return (
    <div className="grid gap-6 pb-28">
      {projects.length === 0 && (
        <p className="text-muted-foreground">Noch keine Projekte. Leg dein erstes Strickprojekt an.</p>
      )}
      <Group title="Auf den Nadeln" projects={projects.filter((p) => !finished(p))} />
      <Group title="Abgekettet" projects={projects.filter(finished)} />
      <Button
        size="lg"
        className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 px-6 shadow-lg shadow-primary/30"
        onClick={() => setCreating(true)}
      >
        <Plus aria-hidden /> Neues Projekt
      </Button>
      {creating && (
        <TitleForm heading="Neues Projekt" label="Name" onSave={create} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}

function Group({ title, projects }: { title: string; projects: Project[] }) {
  if (projects.length === 0) return null
  return (
    <section>
      <h2 className="mb-2 px-4 text-sm font-bold tracking-wide text-muted-foreground uppercase">{title}</h2>
      <ul className="seam divide-y overflow-hidden rounded-[1.75rem] border bg-card shadow-[0_8px_24px_-12px] shadow-primary/30">
        {projects.map((p) => (
          <li key={p.id}>
            <ProjectRow project={p} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function ProjectRow({ project: p }: { project: Project }) {
  const current = currentChapter(p)
  const done = p.chapters.filter(isChapterDone).length
  return (
    <Link
      to={`/p/${p.id}`}
      className="flex min-h-16 items-center gap-4 px-5 py-4 outline-none focus-visible:bg-accent"
    >
      <span
        className={`grid size-12 shrink-0 place-items-center rounded-2xl ${current || p.chapters.length === 0 ? 'bg-accent text-primary' : 'bg-highlight-soft text-highlight-foreground'}`}
      >
        {current || p.chapters.length === 0 ? <YarnIcon className="size-6" /> : <CircleCheck aria-hidden />}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-lg font-bold text-foreground">{p.title}</span>
        <span className="truncate text-sm text-muted-foreground tabular-nums">
          {current ? `${current.title} · ` : ''}
          {done}/{p.chapters.length} Kapitel · {rowsLabel(p.rows)}
        </span>
        {current && (
          <span className="mt-1.5 overflow-hidden">
            <Stitches done={done} total={p.chapters.length} />
          </span>
        )}
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  )
}
