import { useState } from 'react'
import { db, newId } from '@/lib/db'
import { uploadPending } from '../api/upload'
import { type DraftChapter, suggest, textLines } from '../utils/suggest'
import { arrangeVariants } from '../utils/variants'
import { type Picked, PickStep } from './pick-step'
import { PreviewStep } from './preview-step'
import { type Setup, SetupStep } from './setup-step'

// PDF wählen → Größe wählen → Vorschlag korrigieren → Projekt anlegen.
export function ImportFlow({ onDone }: { onDone: (projectId: string) => void }) {
  const [picked, setPicked] = useState<Picked>()
  const [setup, setSetup] = useState<Setup>()
  const [chapters, setChapters] = useState<DraftChapter[]>([])

  if (!picked) return <PickStep onPicked={(p) => setPicked({ ...p, lines: textLines(p.lines) })} />

  if (!setup)
    return (
      <SetupStep
        lines={picked.lines}
        fileName={picked.file.name}
        onNext={(s) => {
          setSetup(s)
          setChapters(suggest(arrangeVariants(picked.lines), s.size))
        }}
      />
    )

  const save = async () => {
    const id = newId()
    const now = Date.now()
    await db.transaction('rw', db.projects, db.pdfs, async () => {
      await db.pdfs.put({ id, data: picked.file, uploaded: false })
      await db.projects.add({
        id,
        title: setup.title,
        createdAt: now,
        updatedAt: now,
        rows: 0,
        pdf: { name: picked.file.name.slice(0, 200) },
        chapters: chapters.filter((c) => c.selected).map(({ selected, text, ...c }) => c),
      })
    })
    uploadPending()
    onDone(id)
  }

  return (
    <PreviewStep
      title={setup.title}
      subtitle={[setup.sizeLabel && `Größe ${setup.sizeLabel}`].filter(Boolean).join(' · ')}
      chapters={chapters}
      onChange={setChapters}
      onBack={() => setSetup(undefined)}
      onSave={save}
    />
  )
}
