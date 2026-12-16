export type PdfRepository = {
  get(id: string): Promise<ReadableStream | undefined>
  put(id: string, pdf: ArrayBuffer): Promise<void>
}

export function r2Repository(bucket: R2Bucket): PdfRepository {
  return {
    get: async (id) => (await bucket.get(`${id}.pdf`))?.body,
    put: async (id, pdf) => void (await bucket.put(`${id}.pdf`, pdf)),
  }
}
