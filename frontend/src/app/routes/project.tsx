import { ChevronLeft, FileText } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ProjectView } from '@/features/projects/components/project-view'

export function ProjectRoute() {
  const { id = '' } = useParams()
  return (
    <div className="split:grid split:grid-cols-2">
      {/* shortcut: Platzhalter, bis der PDF-Import in develop ist; dann hier die PDF-Anzeige einhängen */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-3 p-4 pr-2 split:flex">
        <h2 className="min-h-11 content-center font-bold">Anleitung</h2>
        <div className="grid flex-1 place-content-center justify-items-center gap-3 rounded-[1.25rem] border bg-card p-8 text-center text-muted-foreground shadow-sm">
          <FileText aria-hidden className="size-10 text-seam" />
          <p>Hier erscheint die Anleitung als PDF.</p>
        </div>
      </aside>
      <div className="min-w-0">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1 px-3 pt-2 font-semibold">
          <ChevronLeft aria-hidden className="size-5" /> Projekte
        </Link>
        <ProjectView id={id} />
      </div>
    </div>
  )
}
