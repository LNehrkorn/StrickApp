import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { startSync } from '@/features/sync/sync'
import { ProjectRoute } from './routes/project'
import { ProjectsRoute } from './routes/projects'

startSync()

const router = createBrowserRouter([
  { path: '/', element: <ProjectsRoute /> },
  { path: '/p/:id', element: <ProjectRoute /> },
])

export function AppRouter() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  )
}
