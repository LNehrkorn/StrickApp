import { Share, Trash2, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { usePhotoUrl } from './photo'

type Props = { id: string; title: string; onRemove: () => void; onClose: () => void }

// Ein Foto groß; <dialog> bringt Fokusfalle und Schließen per Escape schon mit.
export function PhotoViewer({ id, title, onRemove, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const url = usePhotoUrl(id)
  useEffect(() => ref.current?.showModal(), [])

  const share = async () => {
    if (!url) return
    const file = new File([await (await fetch(url)).blob()], `${title}.jpg`, { type: 'image/jpeg' })
    await navigator.share({ files: [file], title }).catch(() => {})
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={`Foto: ${title}`}
      className="m-0 size-full max-h-none max-w-none bg-transparent p-4 backdrop:bg-[oklch(0.2_0.04_350/0.92)] motion-safe:animate-[pop_200ms_ease-out]"
    >
      <div className="mx-auto grid h-full max-w-3xl content-center gap-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {url && <img src={url} alt="" className="max-h-[70dvh] w-full rounded-3xl object-contain" />}
        <p className="text-center font-bold text-white">{title}</p>
        <div className="flex justify-center gap-2">
          {'share' in navigator && (
            <Button variant="secondary" size="lg" onClick={share}>
              <Share aria-hidden /> Teilen
            </Button>
          )}
          <Button
            variant="secondary"
            size="lg"
            onClick={() => {
              onRemove()
              onClose()
            }}
          >
            <Trash2 aria-hidden /> Entfernen
          </Button>
          <Button variant="secondary" size="icon-lg" aria-label="Schließen" onClick={onClose}>
            <X aria-hidden />
          </Button>
        </div>
      </div>
    </dialog>
  )
}
