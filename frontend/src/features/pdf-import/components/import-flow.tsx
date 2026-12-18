import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { db, newId } from '@/lib/db'
import { type AiQuota, aiQuota, structureWithAi } from '../api/structure'
import { uploadPending } from '../api/upload'
import { unsure } from '../utils/ai'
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
  const [quota, setQuota] = useState<AiQuota>()
  const [thinking, setThinking] = useState(false)
  const [byAi, setByAi] = useState(false)

  useEffect(() => {
    aiQuota().then(setQuota)
  }, [])

  // Nur wenn die Regeln unsicher sind, ordnet die KI die gelesenen Schritte neu; klappt das nicht, bleibt der Vorschlag der App.
  const recognize = async (ruled: DraftChapter[]) => {
    setChapters(ruled)
    setByAi(false)
    if (!quota?.left || !unsure(ruled)) return
    setThinking(true)
    try {
      setChapters(await structureWithAi(ruled))
      setByAi(true)
      setQuota({ ...quota, left: quota.left - 1 })
    } catch {
      aiQuota().then(setQuota)
      toast('Die KI hat gerade keine Zeit', { description: 'Die App hat die Anleitung selbst gelesen.' })
    }
    setThinking(false)
  }

  if (!picked || thinking) return <PickStep onPicked={setPicked} quota={quota} thinking={thinking} />

  if (!setup)
    return (
      <SetupStep
        lines={picked.lines}
        fileName={picked.file.name}
        onNext={(s) => {
          setSetup(s)
          recognize(suggest(arrangeVariants(textLines(picked.lines)), s.size))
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
      subtitle={[setup.sizeLabel && `Größe ${setup.sizeLabel}`, byAi && 'mit KI erkannt']
        .filter(Boolean)
        .join(' · ')}
      chapters={chapters}
      onChange={setChapters}
      onBack={() => setSetup(undefined)}
      onSave={save}
    />
  )
}
