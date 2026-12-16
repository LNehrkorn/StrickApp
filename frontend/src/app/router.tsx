import { createBrowserRouter, RouterProvider } from 'react-router'
import { ProjectsRoute } from './routes/projects'

const router = createBrowserRouter([{ path: '/', element: <ProjectsRoute /> }])

export function AppRouter() {
  return <RouterProvider router={router} />
}
