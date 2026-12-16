import { ProjectList } from '@/features/projects/components/project-list'
import { SyncButton } from '@/features/sync/components/sync-button'

export function ProjectsRoute() {
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-8">
      <header className="mb-6 flex items-center gap-3">
        <h1 className="flex-1 text-3xl font-bold tracking-tight">Meine Projekte</h1>
        <SyncButton />
      </header>
      <ProjectList />
    </main>
  )
}
