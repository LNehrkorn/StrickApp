import { YarnLine } from '@/components/yarn-line'
import { ProjectList } from '@/features/projects/components/project-list'
import { SyncButton } from '@/features/sync/components/sync-button'

export function ProjectsRoute() {
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-8">
      <div className="flex justify-end">
        <SyncButton />
      </div>
      <header className="mb-6 px-1">
        <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight">Meine Projekte</h1>
        <YarnLine />
      </header>
      <ProjectList />
    </main>
  )
}
