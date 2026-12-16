import { FileUp, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import type { Line } from '../utils/lines'
import { readPdf } from '../utils/read-pdf'

export type Picked = { file: File; lines: Line[] }

export function PickStep({ onPicked }: { onPicked: (picked: Picked) => void }) {
  const [reading, setReading] = useState(false)

  const pick = async (file?: File) => {
    if (!file) return
    setReading(true)
    const lines = await readPdf(await file.arrayBuffer()).catch(() => [])
    setReading(false)
    if (lines.length) return onPicked({ file, lines })
    toast.error('In dieser PDF ist kein Text zu finden.', {
      description: 'Eingescannte Anleitungen kann die App noch nicht lesen.',
    })
  }

  return (
    <label className="seam grid cursor-pointer justify-items-center gap-3 rounded-[1.75rem] border bg-card px-6 py-12 text-center shadow-[0_8px_24px_-12px] shadow-primary/30 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
      <span className="grid size-16 place-items-center rounded-3xl bg-accent text-primary">
        {reading ? (
          <LoaderCircle className="size-8 animate-spin" aria-hidden />
        ) : (
          <FileUp className="size-8" aria-hidden />
        )}
      </span>
      <span className="text-xl font-bold">{reading ? 'Anleitung wird gelesen …' : 'PDF auswählen'}</span>
      <span className="max-w-xs text-muted-foreground">
        Die App liest die Anleitung, schlägt Kapitel, ToDos und Zähler vor und hebt die PDF im Projekt auf.
      </span>
      <input
        type="file"
        accept="application/pdf"
        className="sr-only"
        disabled={reading}
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </label>
  )
}
