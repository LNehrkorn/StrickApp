import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PdfViewer } from '@/features/pdf-import/components/pdf-viewer'
import { ProjectView } from '@/features/projects/components/project-view'
import { db } from '@/lib/db'

export function ProjectRoute() {
  const { id = '' } = useParams()
  // shortcut: PDFs liegen nur auf dem Gerät, das sie importiert hat; mit R2 auch von dort laden.
  const pdf = useLiveQuery(() => db.pdfs.get(id), [id])
  return (
    <div className={pdf ? 'split:grid split:grid-cols-2' : undefined}>
      {pdf && (
        <aside className="sticky top-0 hidden h-dvh flex-col gap-3 py-4 pl-4 split:flex">
          <h2 className="min-h-11 content-center truncate pr-4 font-bold">Anleitung</h2>
          <div className="flex-1 overflow-y-auto overscroll-contain pr-2">
            <PdfViewer file={pdf.data} />
          </div>
        </aside>
      )}
      <div className="min-w-0">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1 px-3 pt-2 font-semibold">
          <ChevronLeft aria-hidden className="size-5" /> Projekte
        </Link>
        <ProjectView id={id} />
      </div>
    </div>
  )
}
