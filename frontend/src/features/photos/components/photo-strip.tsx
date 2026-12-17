import { ImagePlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { db, newId } from '@/lib/db'
import { cn } from '@/lib/utils'
import { uploadPendingPhotos } from '../api/upload'
import { shrink } from '../utils/shrink'
import { Photo } from './photo'
import { PhotoViewer } from './photo-viewer'

type Props = {
  photos: string[]
  title: string // für das große Foto und den Dateinamen beim Teilen
  // bekommt eine Änderung statt der fertigen Liste, weil Fotos erst nach dem Verkleinern dazukommen
  onChange: (change: (photos: string[]) => string[]) => void
  canAdd: boolean
  small?: boolean
}

// Eine Reihe Fotos mit Kachel zum Hinzufügen; Tippen öffnet ein Foto groß.
export function PhotoStrip({ photos, title, onChange, canAdd, small }: Props) {
  const [open, setOpen] = useState<string>()
  const tile = cn('shrink-0', small ? 'size-14 rounded-2xl' : 'size-20 rounded-[1.25rem]')

  const add = async (files: FileList | null) => {
    const ids: string[] = []
    for (const file of files ?? []) {
      try {
        const id = newId()
        await db.photos.put({ id, data: await shrink(file), uploaded: false })
        ids.push(id)
      } catch {
        toast.error(`„${file.name}“ konnte nicht gelesen werden.`)
      }
    }
    if (ids.length === 0) return
    onChange((prev) => [...prev, ...ids].slice(-30))
    uploadPendingPhotos()
  }

  if (photos.length === 0 && !canAdd) return null
  return (
    <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 py-1">
      {canAdd && (
        <label
          className={cn(
            tile,
            'grid cursor-pointer place-content-center justify-items-center gap-0.5 border-2 border-dashed border-seam bg-card text-sm font-bold text-primary focus-within:ring-2 focus-within:ring-ring',
          )}
        >
          <ImagePlus aria-hidden className="size-5" />
          {!small && 'Foto'}
          <input
            type="file"
            accept="image/*"
            multiple
            aria-label="Foto hinzufügen"
            className="sr-only"
            onChange={(e) => add(e.target.files).finally(() => (e.target.value = ''))}
          />
        </label>
      )}
      {photos.map((id, i) => (
        <button
          key={id}
          type="button"
          aria-label={`Foto ${i + 1} groß ansehen`}
          onClick={() => setOpen(id)}
          className="shrink-0 rounded-[1.25rem] motion-safe:active:scale-[0.96] motion-safe:transition-transform"
        >
          <Photo id={id} className={tile} />
        </button>
      ))}
      {open && (
        <PhotoViewer
          id={open}
          title={title}
          onRemove={() => onChange((prev) => prev.filter((p) => p !== open))}
          onClose={() => setOpen(undefined)}
        />
      )}
    </div>
  )
}
