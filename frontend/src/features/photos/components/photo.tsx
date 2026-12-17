import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo } from 'react'
import { db } from '@/lib/db'
import { cn } from '@/lib/utils'

// Liefert eine Bild-URL zum Foto; von einem anderen Gerät wird es einmal geholt und dann offline behalten.
export function usePhotoUrl(id: string) {
  const photo = useLiveQuery(() => db.photos.get(id).then((p) => p ?? null), [id])
  const url = useMemo(() => photo && URL.createObjectURL(photo.data), [photo])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  useEffect(() => {
    if (photo !== null) return
    fetch(`/api/photos/${id}`)
      .then((r) => (r.ok ? r.blob() : undefined))
      .then((data) => data && db.photos.put({ id, data, uploaded: true }))
      .catch(() => {})
  }, [id, photo])
  return url
}

export function Photo({ id, className }: { id: string; className?: string }) {
  const url = usePhotoUrl(id)
  return (
    <span className={cn('block overflow-hidden bg-accent', className)}>
      {url && <img src={url} alt="" className="size-full object-cover" />}
    </span>
  )
}
