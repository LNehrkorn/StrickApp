import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { type Item, type Line, toLines } from './lines'

GlobalWorkerOptions.workerSrc = worker

// pdf.js übernimmt den Puffer; mit der Kopie bleibt das Original zum Speichern erhalten.
export const openPdf = (data: ArrayBuffer) => getDocument({ data: new Uint8Array(data.slice(0)) }).promise

export async function readPdf(data: ArrayBuffer): Promise<Line[]> {
  const doc = await openPdf(data)
  const lines: Line[] = []
  for (let page = 1; page <= doc.numPages; page++) {
    const { items } = await (await doc.getPage(page)).getTextContent()
    lines.push(...toLines(items.filter((i) => 'str' in i) as Item[], page))
  }
  return lines
}
