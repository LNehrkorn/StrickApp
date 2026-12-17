import { db } from '@/lib/db'

// Lädt Fotos, die noch nur auf dem Gerät liegen, ins Backend; offline wird es beim nächsten Online-Sein wiederholt.
export async function uploadPendingPhotos() {
  for (const photo of await db.photos.filter((p) => !p.uploaded).toArray()) {
    const res = await fetch(`/api/photos/${photo.id}`, { method: 'PUT', body: photo.data }).catch(
      () => undefined,
    )
    if (res?.ok) await db.photos.update(photo.id, { uploaded: true })
  }
}

export function startPhotoUpload() {
  uploadPendingPhotos()
  window.addEventListener('online', uploadPendingPhotos)
}
