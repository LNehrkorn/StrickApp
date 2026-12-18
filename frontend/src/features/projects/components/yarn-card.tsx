import type { Project } from '@strickapp/shared/project'
import { Check, Minus, Plus, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { YarnIcon } from '@/components/yarn-icon'
import { update } from '@/lib/db'
import { projectProgress } from '../utils/progress'
import { skeinLabel, yarnForecast } from '../utils/yarn'

// Garn-Tracker: verbrauchte Knäuel zählen und sehen, ob das Garn bis zum Ende reicht.
export function YarnCard({ project }: { project: Project }) {
  const yarn = project.yarn
  if (!yarn) return null
  const progress = projectProgress(project)
  const { left, needed, enough } = yarnForecast(yarn, progress)
  const use = (delta: number) =>
    update(project, (p) => {
      if (p.yarn) p.yarn.used = Math.max(0, p.yarn.used + delta)
    })
  const total = Math.max(1, Math.ceil(yarn.skeins))

  return (
    <section className="grid gap-3 rounded-[1.75rem] border bg-card p-4 shadow-[0_8px_24px_-12px] shadow-primary/30">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <YarnIcon className="size-5 text-primary" /> Garn
        </h2>
        <span className="truncate text-sm text-muted-foreground">
          {[yarn.name, yarn.color].filter(Boolean).join(' · ')}
        </span>
      </div>
      <div className="flex items-center gap-3 rounded-full bg-accent p-2">
        <Button
          variant="outline"
          size="icon"
          className="size-12 bg-card"
          aria-label="Ein halbes Knäuel weniger"
          onClick={() => use(-0.5)}
          disabled={yarn.used === 0}
        >
          <Minus aria-hidden />
        </Button>
        <output aria-live="polite" className="min-w-0 flex-1 text-center font-bold tabular-nums">
          {yarn.used.toLocaleString('de-DE')} von {skeinLabel(yarn.skeins)}n
          <span className="block text-xs font-semibold text-muted-foreground">verbraucht</span>
        </output>
        <Button
          variant="outline"
          size="icon"
          className="size-12 bg-card"
          aria-label="Ein halbes Knäuel mehr"
          onClick={() => use(0.5)}
        >
          <Plus aria-hidden />
        </Button>
      </div>
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: feste Reihe von Knäueln
            key={i}
            className="h-2.5 flex-1 rounded-full bg-accent bg-no-repeat"
            style={{
              backgroundImage: 'linear-gradient(var(--primary), var(--primary))',
              backgroundSize: `${Math.min(1, Math.max(0, yarn.used - i)) * 100}% 100%`,
            }}
          />
        ))}
      </div>
      <div
        className={`flex items-start gap-3 rounded-2xl p-3 ${enough === false ? 'bg-destructive/10' : 'bg-highlight-soft'}`}
      >
        {enough === false ? (
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-destructive" />
        ) : (
          <Check aria-hidden className="mt-0.5 size-5 shrink-0" />
        )}
        <p className="text-sm">
          <b className="block text-base">
            {needed === undefined
              ? `Noch ${skeinLabel(left)} übrig`
              : enough
                ? 'Reicht voraussichtlich'
                : 'Wird knapp'}
          </b>
          {needed === undefined
            ? 'Ab 10 % Fortschritt rechne ich hoch, ob es reicht.'
            : `Bei ${progress} % hast du ${skeinLabel(yarn.used)} gebraucht. Hochgerechnet sind es ${skeinLabel(needed)}, du hast ${skeinLabel(yarn.skeins)}.`}
          {enough === false && ` Besser ${skeinLabel(needed - yarn.skeins)} nachkaufen.`}
          {yarn.metersPerSkein && ` Übrig sind etwa ${Math.round(left * yarn.metersPerSkein)} m.`}
        </p>
      </div>
    </section>
  )
}
