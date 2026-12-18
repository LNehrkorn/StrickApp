import { ChevronRight, FileUp, NotebookPen } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { YarnLine } from '@/components/yarn-line'
import { Photo } from '@/features/photos/components/photo'
import { ProjectList } from '@/features/projects/components/project-list'

export function ProjectsRoute() {
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-8">
      <header className="mb-6 px-1">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-12 shrink-0 rounded-xl shadow-sm" />
          <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight">Meine Projekte</h1>
        </div>
        <YarnLine />
        <Button asChild variant="outline" className="mt-3 bg-card">
          <Link to="/techniken">
            <NotebookPen aria-hidden /> Meine Techniken <ChevronRight aria-hidden />
          </Link>
        </Button>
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
