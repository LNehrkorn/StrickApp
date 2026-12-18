import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { db, newId } from '@/lib/db'
import { type AiQuota, aiQuota, planWithAi } from '../api/structure'
import { uploadPending } from '../api/upload'
import { applyPlan, type Plan } from '../utils/ai'
import { findSizeLists } from '../utils/sizes'
import { type DraftChapter, finish, skeleton, textLines } from '../utils/suggest'
import { arrangeVariants } from '../utils/variants'
import { type Picked, PickStep } from './pick-step'
import { PreviewStep } from './preview-step'
import { type Setup, SetupStep } from './setup-step'

// PDF wählen → (KI liest im Hintergrund) Größe wählen → Vorschlag korrigieren → Projekt anlegen.
export function ImportFlow({ onDone }: { onDone: (projectId: string) => void }) {
  const [picked, setPicked] = useState<Picked>()
  const [setup, setSetup] = useState<Setup>()
  const [chapters, setChapters] = useState<DraftChapter[]>([])
  const [quota, setQuota] = useState<AiQuota>()
  const [plan, setPlan] = useState<Plan | 'pending'>()

  useEffect(() => {
    aiQuota().then(setQuota)
  }, [])

  const skel = useMemo(() => picked && skeleton(arrangeVariants(textLines(picked.lines))), [picked])

  // Die KI läuft, während man die Größe wählt; ist das Limit erreicht oder klappt es nicht, liest die App selbst.
  const read = async (p: Picked) => {
    setPicked(p)
    // Ist die Anzeige noch nicht geladen (langsames Netz), jetzt nachfragen, statt ohne KI weiterzumachen.
    setPlan('pending')
    const known = quota ?? (await aiQuota())
    if (!known?.left) return setPlan(undefined)
    const head = p.lines
      .filter((l) => l.page <= 2)
      .map((l) => l.text)
      .join('\n')
    try {
      setPlan(await planWithAi(head, skeleton(arrangeVariants(textLines(p.lines)))))
      setQuota({ ...known, left: known.left - 1 })
    } catch {
      setPlan(undefined)
      aiQuota().then(setQuota)
      toast('Die KI hat gerade keine Zeit', { description: 'Die App hat die Anleitung selbst gelesen.' })
    }
  }

  if (!picked || !skel) return <PickStep onPicked={read} quota={quota} />

  const byAi = plan && plan !== 'pending' ? plan : undefined
  if (!setup)
    return (
      <SetupStep
        lines={picked.lines}
        lists={byAi?.sizes?.length ? byAi.sizes : findSizeLists(picked.lines.map((l) => l.text))}
        pending={plan === 'pending'}
        fileName={picked.file.name}
        onNext={(s) => {
          setSetup(s)
          setChapters(finish(byAi ? applyPlan(skel, byAi) : skel, s.size))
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
