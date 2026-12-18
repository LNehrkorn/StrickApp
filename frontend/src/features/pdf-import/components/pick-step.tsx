import { FileUp, LoaderCircle, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import type { AiQuota } from '../api/structure'
import type { Line } from '../utils/lines'
import { readPdf } from '../utils/read-pdf'

export type Picked = { file: File; lines: Line[] }

// Das Gratis-Kontingent von Workers AI beginnt um 0 Uhr UTC neu.
const resetHour = () => {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).getHours()
}

type Props = { onPicked: (picked: Picked) => void; quota?: AiQuota; thinking?: boolean }

export function PickStep({ onPicked, quota, thinking }: Props) {
  const [reading, setReading] = useState(false)
  const busy = reading || thinking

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
        {busy ? (
          <LoaderCircle className="size-8 animate-spin" aria-hidden />
        ) : (
          <FileUp className="size-8" aria-hidden />
        )}
      </span>
      <span className="text-xl font-bold">
        {thinking ? 'KI liest die Anleitung …' : reading ? 'Anleitung wird gelesen …' : 'PDF auswählen'}
      </span>
      <span className="max-w-xs text-muted-foreground">
        {thinking
          ? 'Das dauert etwa 20 Sekunden. Kapitel, Abschnitte und Zähler werden erkannt.'
          : 'Die App liest die Anleitung, schlägt Kapitel, ToDos und Zähler vor und hebt die PDF im Projekt auf.'}
      </span>
      {!busy && quota && quota.left > 0 && (
        <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 font-semibold text-primary tabular-nums">
          <Sparkles className="size-4" aria-hidden />
          Mit KI · heute noch {quota.left} von {quota.limit}
        </span>
      )}
      {!busy && quota?.left === 0 && (
        <span className="mt-2 grid gap-1 rounded-3xl bg-accent px-5 py-4">
          <span className="font-semibold text-balance">
            <Sparkles className="mr-2 inline size-4 align-[-2px]" aria-hidden />
            Heute keine KI-Erkennung mehr
          </span>
          <span className="text-muted-foreground">
            Ab {resetHour()} Uhr nachts wieder {quota.limit}. Bis dahin liest die App die Anleitung wie
            bisher.
          </span>
        </span>
      )}
      <input
        type="file"
        accept="application/pdf"
        className="sr-only"
        disabled={busy}
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </label>
  )
}
