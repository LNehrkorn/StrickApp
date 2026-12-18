import { useLiveQuery } from 'dexie-react-hooks'
import { FileUp, NotebookPen } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { YarnIcon } from '@/components/yarn-icon'
import { YarnLine } from '@/components/yarn-line'
import { Photo } from '@/features/photos/components/photo'
import { ProjectList } from '@/features/projects/components/project-list'
import { db } from '@/lib/db'
import { usedOf } from '@/lib/stash'

function Tile({ to, icon, title, sub }: { to: string; icon: ReactNode; title: string; sub: string }) {
  return (
    <Link
      to={to}
      className="grid min-w-0 flex-1 gap-1 rounded-[1.5rem] text-foreground border bg-card p-3.5 shadow-[0_8px_24px_-12px] shadow-primary/30 outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.97]"
    >
      <span className="mb-1 grid size-10 place-items-center rounded-xl bg-accent text-primary">{icon}</span>
      <span className="truncate font-bold text-foreground">{title}</span>
      <span className="truncate text-sm text-muted-foreground tabular-nums">{sub}</span>
    </Link>
  )
}

export function ProjectsRoute() {
  const techniques = useLiveQuery(() => db.techniques.filter((t) => !t.deleted).count()) ?? 0
  const stash = useLiveQuery(async () => {
    const [yarns, projects] = await Promise.all([
      db.stash.filter((y) => !y.deleted).toArray(),
      db.projects.toArray(),
    ])
    const free = yarns.reduce((sum, y) => sum + Math.max(0, y.skeins - usedOf(y.id, projects)), 0)
    return `${yarns.length} ${yarns.length === 1 ? 'Sorte' : 'Sorten'} · ${free.toLocaleString('de-DE')} frei`
  })
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-8">
      <header className="mb-6 px-1">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-12 shrink-0 rounded-xl shadow-sm" />
          <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight">Meine Projekte</h1>
        </div>
        <YarnLine />
        <nav className="mt-3 flex gap-2.5">
          <Tile
            to="/techniken"
            icon={<NotebookPen aria-hidden className="size-5" />}
            title="Meine Techniken"
            sub={`${techniques} ${techniques === 1 ? 'Notiz' : 'Notizen'}`}
          />
          <Tile to="/garn" icon={<YarnIcon className="size-5" />} title="Mein Garn" sub={stash ?? ''} />
        </nav>
      </header>
      <ProjectList
        cover={(p) => p.photos?.[0] && <Photo id={p.photos[0]} />}
        actions={
          <Button asChild variant="outline" size="lg" className="bg-card shadow-lg shadow-primary/20">
            <Link to="/import">
              <FileUp aria-hidden /> Aus PDF
            </Link>
          </Button>
        }
      />
    </main>
  )
}
