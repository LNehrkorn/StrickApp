import { Languages } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { DraftChapter } from '../utils/suggest'
import { isEnglish, translateChapters, translateOnServer } from '../utils/translate'

type Props = { chapters: DraftChapter[]; onChange: (chapters: DraftChapter[]) => void }

// Bietet bei englischen Anleitungen die Übersetzung an; braucht Internet, weil das Sprachmodell auf dem Server läuft.
export function TranslateBanner({ chapters, onChange }: Props) {
  const [show, setShow] = useState(() => isEnglish(chapters))
  const [busy, setBusy] = useState(false)
  if (!show) return null

  const run = async () => {
    setBusy(true)
    try {
      onChange(await translateChapters(chapters, translateOnServer))
      setShow(false)
      toast.success('Auf Deutsch übersetzt', { description: 'Das Original steht in der Notiz.' })
    } catch {
      toast.error('Übersetzen hat nicht geklappt. Bist du online? Versuch es gleich noch mal.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="grid gap-3 rounded-[1.5rem] bg-highlight-soft p-4" aria-live="polite">
      <div className="flex gap-3">
        <Languages aria-hidden className="mt-0.5 size-5 shrink-0 text-highlight-foreground" />
        <p>
          <b className="block">Englische Anleitung erkannt</b>
          <span className="text-sm">
            Soll ich sie auf Deutsch übersetzen? Abkürzungen werden zu deutschen Strick-Kürzeln.
          </span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="lg" onClick={run} disabled={busy}>
          {busy ? 'Übersetze …' : 'Auf Deutsch übersetzen'}
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="bg-card"
          onClick={() => setShow(false)}
          disabled={busy}
        >
          Englisch lassen
        </Button>
      </div>
    </section>
  )
}
