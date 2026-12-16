import { ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ProjectView } from '@/features/projects/components/project-view'

export function ProjectRoute() {
  const { id = '' } = useParams()
  return (
    <>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-1 px-3 pt-2 text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft aria-hidden className="size-5" /> Projekte
      </Link>
      <ProjectView id={id} />
    </>
  )
}
