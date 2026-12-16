import type { PdfRepository } from './repository'

export const maxPdfBytes = 30 * 1024 * 1024

// Nur echte PDFs bis 30 MB; die ersten Bytes jeder PDF sind „%PDF-“.
export async function savePdf(repo: PdfRepository, id: string, pdf: ArrayBuffer) {
  const head = new TextDecoder().decode(pdf.slice(0, 5))
  if (head !== '%PDF-' || pdf.byteLength > maxPdfBytes) return false
  await repo.put(id, pdf)
  return true
}
