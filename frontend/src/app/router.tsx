import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { ProjectsRoute } from './routes/projects'

const router = createBrowserRouter([{ path: '/', element: <ProjectsRoute /> }])

export function AppRouter() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  )
}
