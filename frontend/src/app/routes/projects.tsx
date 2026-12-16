import { ProjectList } from '@/features/projects/components/project-list'

export function ProjectsRoute() {
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-8">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Meine Projekte</h1>
      <ProjectList />
    </main>
  )
}
