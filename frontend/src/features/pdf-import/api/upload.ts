import { db } from '@/lib/db'

// Lädt PDFs, die noch nur auf dem Gerät liegen, ins Backend; offline wird es beim nächsten Online-Sein wiederholt.
export async function uploadPending() {
  for (const pdf of await db.pdfs.filter((p) => !p.uploaded).toArray()) {
    const res = await fetch(`/api/pdfs/${pdf.id}`, { method: 'PUT', body: pdf.data }).catch(() => undefined)
    if (res?.ok) await db.pdfs.update(pdf.id, { uploaded: true })
  }
}

export function startPdfUpload() {
  uploadPending()
  window.addEventListener('online', uploadPending)
}
