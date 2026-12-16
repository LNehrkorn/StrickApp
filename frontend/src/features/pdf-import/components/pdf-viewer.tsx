import { useEffect, useRef } from 'react'
import { openPdf } from '../utils/read-pdf'

// Zeigt alle Seiten untereinander; Safari kann PDFs in einem iframe nur als erste Seite zeigen.
export function PdfViewer({ file }: { file: Blob }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = ref.current
    if (!box) return
    let cancelled = false
    ;(async () => {
      const doc = await openPdf(await file.arrayBuffer())
      for (let n = 1; n <= doc.numPages && !cancelled; n++) {
        const page = await doc.getPage(n)
        const scale = (box.clientWidth / page.getViewport({ scale: 1 }).width) * devicePixelRatio
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        canvas.className = 'w-full rounded-xl bg-white shadow-sm'
        canvas.setAttribute('aria-label', `Seite ${n} von ${doc.numPages}`)
        canvas.setAttribute('role', 'img')
        await page.render({ canvas, viewport }).promise
        if (!cancelled) box.append(canvas)
      }
    })()
    return () => {
      cancelled = true
      box.replaceChildren()
    }
  }, [file])

  return <div ref={ref} className="grid gap-3" />
}
