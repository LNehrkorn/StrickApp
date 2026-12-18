import type { Technique } from '@strickapp/shared/technique'
import { useLiveQuery } from 'dexie-react-hooks'
import { NotebookPen } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { db } from '@/lib/db'
import { TechniqueSheet } from './technique-sheet'

// Das Schild am Schritt; ein Tipp klappt die Technik auf.
export function TechniqueChip({ id, photos }: { id: string; photos?: (technique: Technique) => ReactNode }) {
  const technique = useLiveQuery(() => db.techniques.get(id), [id])
  const [open, setOpen] = useState(false)
  if (!technique || technique.deleted) return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-9 max-w-full justify-self-start items-center gap-1.5 rounded-full bg-accent px-3 text-sm font-bold text-primary motion-safe:transition-transform motion-safe:active:scale-[0.96]"
      >
        <NotebookPen aria-hidden className="size-4 shrink-0" />
        <span className="truncate">Technik: {technique.title}</span>
      </button>
      {open && <TechniqueSheet id={id} photos={photos} onClose={() => setOpen(false)} />}
    </>
  )
}
