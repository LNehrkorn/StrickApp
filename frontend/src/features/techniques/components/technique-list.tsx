import type { Technique } from '@strickapp/shared/technique'
import { useLiveQuery } from 'dexie-react-hooks'
import { NotebookPen, Plus } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Button } from '@/components/ui/button'
import { db } from '@/lib/db'
import { createTechnique } from '../api/techniques'
import { TechniqueForm } from './technique-form'
import { TechniqueSheet } from './technique-sheet'

type Props = {
  cover?: (technique: Technique) => ReactNode // Vorschaubild, eingesteckt in src/app
  photos?: (technique: Technique) => ReactNode
}

export function TechniqueList({ cover, photos }: Props) {
  const techniques = useLiveQuery(() =>
    db.techniques
      .filter((t) => !t.deleted)
      .toArray()
      .then((ts) => ts.sort((a, b) => a.title.localeCompare(b.title, 'de'))),
  )
  const [creating, setCreating] = useState(false)
  const [open, setOpen] = useState<string>()
  if (techniques === undefined) return null

  return (
    <div className="grid gap-3 pb-28">
      {techniques.length === 0 && (
        <p className="px-1 text-muted-foreground">
          Noch keine Techniken. Lege eine an oder verknüpfe sie direkt beim Bearbeiten eines Schritts.
        </p>
      )}
      {techniques.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => setOpen(t.id)}
          className="flex items-start gap-3 rounded-[1.75rem] border bg-card p-2.5 text-left shadow-[0_8px_24px_-12px] shadow-primary/30 motion-safe:transition-transform motion-safe:active:scale-[0.98]"
        >
          <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-[1.25rem] bg-accent text-primary [&>*]:size-full">
            {cover?.(t) ?? <NotebookPen aria-hidden className="!size-7" />}
          </span>
          <span className="grid min-w-0 gap-0.5 py-1">
            <span className="font-bold">{t.title}</span>
            <span className="line-clamp-2 text-sm text-muted-foreground">{t.note || 'Noch keine Notiz'}</span>
          </span>
        </button>
      ))}
      <div className="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex justify-center px-4">
        <Button size="lg" className="px-6 shadow-lg shadow-primary/30" onClick={() => setCreating(true)}>
          <Plus aria-hidden /> Neue Technik
        </Button>
      </div>
      {creating && (
        <TechniqueForm
          onClose={() => setCreating(false)}
          onSave={({ title, note }) => setOpen(createTechnique(title, note).id)}
        />
      )}
      {open && <TechniqueSheet id={open} photos={photos} onClose={() => setOpen(undefined)} />}
    </div>
  )
}
