import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { type Item, type Line, toLines } from './lines'

GlobalWorkerOptions.workerSrc = worker

export async function readPdf(
  data: ArrayBuffer,
  onPage?: (page: number, pages: number) => void,
): Promise<Line[]> {
  // pdf.js übernimmt den Puffer; mit der Kopie bleibt das Original zum Speichern erhalten.
  const doc = await getDocument({ data: new Uint8Array(data.slice(0)) }).promise
  const lines: Line[] = []
  for (let page = 1; page <= doc.numPages; page++) {
    const { items } = await (await doc.getPage(page)).getTextContent()
    lines.push(...toLines(items.filter((i) => 'str' in i) as Item[], page))
    onPage?.(page, doc.numPages)
  }
  return lines
}
