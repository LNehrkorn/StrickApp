export type PhotoRepository = {
  get(id: string): Promise<ReadableStream | undefined>
  put(id: string, photo: ArrayBuffer): Promise<void>
}

// Fotos liegen im selben Bucket wie die PDFs, unter eigenem Ordner.
export function r2Repository(bucket: R2Bucket): PhotoRepository {
  return {
    get: async (id) => (await bucket.get(`photos/${id}.jpg`))?.body,
    put: async (id, photo) => void (await bucket.put(`photos/${id}.jpg`, photo)),
  }
}
