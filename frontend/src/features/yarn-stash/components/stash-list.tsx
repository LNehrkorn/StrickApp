import type { StashYarn } from '@strickapp/shared/stash'
import { useLiveQuery } from 'dexie-react-hooks'
import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { YarnIcon } from '@/components/yarn-icon'
import { db, newId } from '@/lib/db'
import { usedOf } from '@/lib/stash'
import { StashForm } from './stash-form'

const fmt = (n: number) => n.toLocaleString('de-DE')

function save(yarn: StashYarn, change: Partial<StashYarn>) {
  return db.stash.put({ ...yarn, ...change, updatedAt: Date.now() })
}

// Der Garnvorrat: gekaufte Knäuel zählen; was Projekte verstricken, geht automatisch ab.
export function StashList() {
  const yarns = useLiveQuery(() =>
    db.stash
      .filter((y) => !y.deleted)
      .toArray()
      .then((ys) => ys.sort((a, b) => a.name.localeCompare(b.name, 'de'))),
  )
  const projects =
    useLiveQuery(() => db.projects.filter((p) => !p.deleted && !!p.yarn?.stashId).toArray()) ?? []
  const [form, setForm] = useState<{ yarn?: StashYarn }>()
  if (yarns === undefined) return null

  return (
    <div className="grid gap-3 pb-28">
      {yarns.length === 0 && (
        <p className="px-1 text-muted-foreground">Noch kein Garn. Trag ein, was in deinem Korb liegt.</p>
      )}
      {yarns.map((y) => {
        const used = usedOf(y.id, projects)
        const usedIn = projects.filter((p) => p.yarn?.stashId === y.id && p.yarn.used > 0).map((p) => p.title)
        return (
          <section
            key={y.id}
            className="grid gap-3 rounded-[1.75rem] border bg-card p-3 shadow-[0_8px_24px_-12px] shadow-primary/30"
          >
            <button
              type="button"
              onClick={() => setForm({ yarn: y })}
              aria-label={`${y.name} bearbeiten`}
              className="flex items-center gap-3 text-left"
            >
              <span className="grid size-14 shrink-0 place-items-center rounded-[1.125rem] bg-accent text-primary">
                <YarnIcon className="size-7" />
              </span>
              <span className="grid min-w-0 flex-1">
                <span className="font-bold">{y.name}</span>
                <span className="truncate text-sm text-muted-foreground">
                  {[y.color, y.metersPerSkein && `${y.metersPerSkein} m je Knäuel`]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <span className="text-right">
                <b className="block text-xl tabular-nums">{fmt(Math.max(0, y.skeins - used))}</b>
                <span className="text-xs text-muted-foreground">Knäuel frei</span>
              </span>
            </button>
            <div className="flex items-center gap-3 rounded-full bg-accent p-1.5">
              <Button
                variant="outline"
                size="icon"
                className="size-11 bg-card"
                aria-label={`Ein Knäuel ${y.name} weniger`}
                disabled={y.skeins === 0}
                onClick={() => save(y, { skeins: Math.max(0, y.skeins - 1) })}
              >
                <Minus aria-hidden />
              </Button>
              <output aria-live="polite" className="flex-1 text-center font-bold tabular-nums">
                {fmt(y.skeins)} Knäuel da
              </output>
              <Button
                variant="outline"
                size="icon"
                className="size-11 bg-card"
                aria-label={`Ein Knäuel ${y.name} mehr`}
                onClick={() => save(y, { skeins: y.skeins + 1 })}
              >
                <Plus aria-hidden />
              </Button>
            </div>
            {used > 0 && (
              <p className="px-1 text-sm font-semibold text-primary">
                {fmt(used)} verstrickt in {usedIn.join(', ')}
              </p>
            )}
          </section>
        )
      })}
      <div className="fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex justify-center px-4">
        <Button size="lg" className="px-6 shadow-lg shadow-primary/30" onClick={() => setForm({})}>
          <Plus aria-hidden /> Garn hinzufügen
        </Button>
      </div>
      {form && (
        <StashForm
          value={form.yarn}
          onClose={() => setForm(undefined)}
          onDelete={
            form.yarn
              ? () => {
                  const yarn = form.yarn as StashYarn
                  save(yarn, { deleted: true })
                  toast(`„${yarn.name}“ gelöscht`, {
                    action: { label: 'Rückgängig', onClick: () => save(yarn, { deleted: undefined }) },
                  })
                }
              : undefined
          }
          onSave={(value) => {
            const now = Date.now()
            if (form.yarn) save(form.yarn, value)
            else db.stash.put({ id: newId(), createdAt: now, updatedAt: now, ...value })
          }}
        />
      )}
    </div>
  )
}
