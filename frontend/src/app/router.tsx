import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { startPdfUpload } from '@/features/pdf-import/api/upload'
import { startPhotoUpload } from '@/features/photos/api/upload'
import { startSync } from '@/features/sync/sync'
import { ImportRoute } from './routes/import'
import { ProjectRoute } from './routes/project'
import { ProjectsRoute } from './routes/projects'
import { StashRoute } from './routes/stash'
import { TechniquesRoute } from './routes/techniques'

startSync()
startPdfUpload()
startPhotoUpload()

const router = createBrowserRouter([
  { path: '/', element: <ProjectsRoute /> },
  { path: '/p/:id', element: <ProjectRoute /> },
  { path: '/import', element: <ImportRoute /> },
  { path: '/techniken', element: <TechniquesRoute /> },
  { path: '/garn', element: <StashRoute /> },
])

export function AppRouter() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  )
}
