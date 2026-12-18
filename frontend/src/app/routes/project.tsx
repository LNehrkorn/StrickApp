import type { Project } from '@strickapp/shared/project'
import { ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PdfActions } from '@/features/pdf-import/components/pdf-actions'
import { PhotoStrip } from '@/features/photos/components/photo-strip'
import { ProjectView } from '@/features/projects/components/project-view'
import { TechniqueChip } from '@/features/techniques/components/technique-chip'
import { db, update } from '@/lib/db'
import { TechniquePhotos } from '../technique-photos'

// Liest frisch aus der Datenbank, weil ein Foto erst nach dem Verkleinern dazukommt.
async function changeProject(id: string, mutate: (p: Project) => void) {
  const fresh = await db.projects.get(id)
  if (fresh) await update(fresh, mutate)
}

export function ProjectRoute() {
  const { id = '' } = useParams()
  return (
    <>
      <Link to="/" className="inline-flex min-h-11 items-center gap-1 px-3 pt-2 font-semibold">
        <ChevronLeft aria-hidden className="size-5" /> Projekte
      </Link>
      <ProjectView
        id={id}
        actions={(project) => (
          <>
            <div className="basis-full">
              <PhotoStrip
                photos={project.photos ?? []}
                title={project.title}
                canAdd
                onChange={(change) =>
                  changeProject(id, (p) => {
                    p.photos = change(p.photos ?? [])
                  })
                }
              />
            </div>
            <PdfActions project={project} />
          </>
        )}
        // Fotos am Schritt: hinzufügen im Bearbeiten-Modus, ansehen immer.
        todoExtra={(todo, editing, change) => (
          <>
            {todo.technique && (
              <TechniqueChip id={todo.technique} photos={(t) => <TechniquePhotos technique={t} />} />
            )}
            <PhotoStrip
              small
              photos={todo.photos ?? []}
              title={todo.text}
              canAdd={editing}
              onChange={(next) =>
                change((t) => {
                  t.photos = next(t.photos ?? [])
                })
              }
            />
          </>
        )}
      />
    </>
  )
}
