import type { Project } from '@strickapp/shared/project'
import { useLiveQuery } from 'dexie-react-hooks'
import { FileText, FileUp } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { db, update } from '@/lib/db'
import { uploadPending } from '../api/upload'

// Die Anleitung zum Projekt: öffnen (iOS zeigt PDFs selbst an) oder nachträglich anhängen.
export function PdfActions({ project }: { project: Project }) {
  const pdf = useLiveQuery(() => db.pdfs.get(project.id), [project.id])
  const url = useMemo(() => pdf && URL.createObjectURL(pdf.data), [pdf])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  // Auf einem anderen Gerät importiert: einmal vom Server holen, danach liegt sie auch offline hier.
  useEffect(() => {
    if (!project.pdf || pdf !== undefined) return
    fetch(`/api/pdfs/${project.id}`)
      .then((r) => (r.ok ? r.blob() : undefined))
      .then((data) => data && db.pdfs.put({ id: project.id, data, uploaded: true }))
      .catch(() => {})
  }, [project.id, project.pdf, pdf])

  const attach = async (file?: File) => {
    if (!file) return
    if (file.type !== 'application/pdf') return toast.error('Bitte eine PDF-Datei wählen.')
    await db.pdfs.put({ id: project.id, data: file, uploaded: false })
    await update(project, (p) => {
      p.pdf = { name: file.name.slice(0, 200) }
    })
    uploadPending()
    toast.success('Anleitung angehängt')
  }

  if (url)
    return (
      <Button asChild variant="outline">
        <a href={url} target="_blank" rel="noreferrer">
          <FileText aria-hidden /> Anleitung
        </a>
      </Button>
    )
  if (project.pdf) return null // wird gerade geladen
  return (
    <Button asChild variant="outline">
      <label>
        <FileUp aria-hidden /> PDF anhängen
        <input
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => attach(e.target.files?.[0])}
        />
      </label>
    </Button>
  )
}
