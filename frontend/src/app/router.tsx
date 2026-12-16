import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { ProjectRoute } from './routes/project'
import { ProjectsRoute } from './routes/projects'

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
