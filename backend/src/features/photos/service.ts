import type { PhotoRepository } from './repository'

export const maxPhotoBytes = 5 * 1024 * 1024

// Das Gerät verkleinert jedes Foto zu einem JPEG; JPEGs beginnen immer mit FF D8 FF.
export async function savePhoto(repo: PhotoRepository, id: string, photo: ArrayBuffer) {
  const [a, b, c] = new Uint8Array(photo.slice(0, 3))
  if (a !== 0xff || b !== 0xd8 || c !== 0xff || photo.byteLength > maxPhotoBytes) return false
  await repo.put(id, photo)
  return true
}
