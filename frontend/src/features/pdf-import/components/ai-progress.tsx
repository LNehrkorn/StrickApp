import { Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Progress } from '@/components/ui/progress'

// Die KI meldet keinen Fortschritt; der Balken schätzt nach der Zeit (meist 10–20 s) und bleibt vor dem Ende stehen.
const estimate = (seconds: number) => 95 * (1 - Math.exp(-seconds / 9))
const stage = (p: number) =>
  p < 30
    ? 'Größen werden gesucht'
    : p < 70
      ? 'Kapitel werden geordnet'
      : 'Abschnitte und Links/Rechts werden erkannt'

export function AiProgress() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const timer = setInterval(() => setSeconds((Date.now() - start) / 1000), 250)
    return () => clearInterval(timer)
  }, [])
  const p = estimate(seconds)

  return (
    <div role="status" className="grid gap-2 rounded-3xl bg-accent px-5 py-4">
      <span className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-primary" aria-hidden />
        KI liest die Anleitung …
      </span>
      <Progress value={p} aria-label="Fortschritt der KI" className="h-2.5 bg-card" />
      <span className="text-sm text-muted-foreground">{stage(p)}. Du kannst schon den Namen anpassen.</span>
    </div>
  )
}
