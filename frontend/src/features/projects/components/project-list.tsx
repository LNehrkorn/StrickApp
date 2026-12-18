import type { Project } from '@strickapp/shared/project'
import { SwipeAction } from 'antd-mobile'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, CircleCheck, Plus } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Stitches } from '@/components/stitches'
import { Button } from '@/components/ui/button'
import { YarnIcon } from '@/components/yarn-icon'
import { db, newId, update } from '@/lib/db'
import { currentChapter, projectProgress, rowsLabel } from '../utils/progress'
import { TitleForm } from './forms'

type Props = {
  actions?: ReactNode // weitere Knöpfe neben „Neues Projekt“, z. B. der PDF-Import
  cover?: (project: Project) => ReactNode // Titelbild in der Fertig-Galerie
}

export function ProjectList({ actions, cover }: Props) {
  const projects = useLiveQuery(() =>
    db.projects
      .orderBy('updatedAt')
      .reverse()
      .filter((p) => !p.deleted)
      .toArray(),
  )
  const [creating, setCreating] = useState<'open' | 'finished'>()
  const navigate = useNavigate()

  const create = async (title: string) => {
    const now = Date.now()
    const done = creating === 'finished'
    const id = await db.projects.add({
      id: newId(),
      title,
      createdAt: now,
      updatedAt: now,
      rows: 0,
      chapters: [],
      finished: done || undefined,
    })
    navigate(`/p/${id}`)
    if (done) toast.success('In der Fertig-Galerie', { description: 'Füge oben mit „Foto“ Bilder hinzu.' })
  }

  if (projects === undefined) return null
  const finished = (p: Project) => !!p.finished || (p.chapters.length > 0 && !currentChapter(p))
  return (
    <div className="grid gap-6 pb-28">
      {projects.length === 0 && (
        <p className="text-muted-foreground">Noch keine Projekte. Leg dein erstes Strickprojekt an.</p>
      )}
      <Group title="Auf den Nadeln" projects={projects.filter((p) => !finished(p))} />
      <Gallery projects={projects.filter(finished)} cover={cover} onAdd={() => setCreating('finished')} />
      <div className="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex justify-center gap-3 px-4">
        {actions}
        <Button size="lg" className="px-6 shadow-lg shadow-primary/30" onClick={() => setCreating('open')}>
          <Plus aria-hidden /> Neues Projekt
        </Button>
      </div>
      {creating && (
        <TitleForm
          heading={creating === 'finished' ? 'Fertiges Projekt eintragen' : 'Neues Projekt'}
          label="Name"
          onSave={create}
          onClose={() => setCreating(undefined)}
        />
      )}
    </div>
  )
}

// Nur markieren, damit das Löschen auf die anderen Geräte synchronisiert wird.
function remove(project: Project) {
  update(project, (p) => {
    p.deleted = true
  })
  toast(`„${project.title}“ gelöscht`, {
    action: { label: 'Rückgängig', onClick: () => update(project, () => {}) },
  })
}

function Group({ title, projects }: { title: string; projects: Project[] }) {
  if (projects.length === 0) return null
  return (
    <section>
      <h2 className="mb-2 px-4 text-sm font-bold tracking-wide text-muted-foreground uppercase">{title}</h2>
      <ul className="seam divide-y rounded-[1.75rem] border bg-card p-2.5 shadow-[0_8px_24px_-12px] shadow-primary/30">
        {projects.map((p) => (
          <li key={p.id} className="overflow-hidden rounded-[1.25rem]">
            <SwipeAction
              rightActions={[{ key: 'delete', text: 'Löschen', color: 'danger', onClick: () => remove(p) }]}
            >
              <ProjectRow project={p} />
            </SwipeAction>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Fertige Projekte als Bilderwand; ohne Foto steht dort das Knäuel.
// Die Kachel zum Eintragen steht immer da, damit auch Projekte von vor der App hineinpassen.
function Gallery({
  projects,
  cover,
  onAdd,
}: {
  projects: Project[]
  cover?: Props['cover']
  onAdd: () => void
}) {
  return (
    <section>
      <h2 className="mb-2 px-4 text-sm font-bold tracking-wide text-muted-foreground uppercase">
        Fertig-Galerie
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {projects.map((p) => (
          <li key={p.id}>
            <Link
              to={`/p/${p.id}`}
              className="block rounded-[1.5rem] border bg-card p-1.5 shadow-[0_8px_24px_-12px] shadow-primary/30 outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.97]"
            >
              <span className="grid aspect-square place-items-center overflow-hidden rounded-[1.125rem] bg-highlight-soft text-highlight-foreground [&>*]:size-full">
                {cover?.(p) ?? <YarnIcon className="!size-12" />}
              </span>
              <span className="block truncate px-1.5 pt-2 font-bold text-foreground">{p.title}</span>
              <span className="block truncate px-1.5 pb-1 text-sm text-muted-foreground tabular-nums">
                {p.rows > 0 ? rowsLabel(p.rows) : 'fertig'}
              </span>
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={onAdd}
            className="grid size-full min-h-40 place-content-center justify-items-center gap-2 rounded-[1.5rem] border-2 border-dashed border-seam bg-card/60 p-3 text-center font-bold text-primary motion-safe:transition-transform motion-safe:active:scale-[0.97]"
          >
            <Plus aria-hidden className="size-7" />
            Fertiges Projekt eintragen
          </button>
        </li>
      </ul>
    </section>
  )
}

function ProjectRow({ project: p }: { project: Project }) {
  const current = currentChapter(p)
  return (
    <Link
      to={`/p/${p.id}`}
      className="flex min-h-16 items-center gap-4 px-3 py-3 outline-none focus-visible:bg-accent"
    >
      <span
        className={`grid size-12 shrink-0 place-items-center rounded-2xl ${current || p.chapters.length === 0 ? 'bg-accent text-primary' : 'bg-highlight-soft text-highlight-foreground'}`}
      >
        {current || p.chapters.length === 0 ? <YarnIcon className="size-6" /> : <CircleCheck aria-hidden />}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-lg font-bold text-foreground">{p.title}</span>
        <span className="truncate text-sm text-muted-foreground tabular-nums">
          {current ? `${projectProgress(p)} % · ${current.title} · ` : `${p.chapters.length} Kapitel · `}
          {rowsLabel(p.rows)}
        </span>
        {current && (
          <span className="mt-1.5">
            <Stitches done={projectProgress(p)} total={100} />
          </span>
        )}
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  )
}
