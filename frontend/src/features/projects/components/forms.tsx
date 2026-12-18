import type { Chapter, Counter, Todo, Yarn } from '@strickapp/shared/project'
import { useLiveQuery } from 'dexie-react-hooks'
import { EditDrawer, Field } from '@/components/edit-drawer'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { db, newId } from '@/lib/db'
import { usedOf } from '@/lib/stash'

type FormProps<T> = {
  value?: T
  onSave: (value: T) => void
  onDelete?: () => void
  onClose: () => void
}

const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim()
const optionalNumber = (data: FormData, name: string) => Number(data.get(name)) || undefined

export function TitleForm({
  heading,
  label,
  value,
  onSave,
  onDelete,
  onClose,
}: FormProps<string> & { heading: string; label: string }) {
  return (
    <EditDrawer
      title={heading}
      onClose={onClose}
      onDelete={onDelete}
      onSubmit={(d) => onSave(text(d, 'title'))}
    >
      <Field label={label}>
        <Input name="title" defaultValue={value} required maxLength={120} autoComplete="off" />
      </Field>
    </EditDrawer>
  )
}

export function ChapterForm({
  value,
  onSave,
  onDelete,
  onClose,
}: FormProps<Pick<Chapter, 'title' | 'doneAfter'>>) {
  return (
    <EditDrawer
      title={value ? 'Kapitel bearbeiten' : 'Neues Kapitel'}
      onClose={onClose}
      onDelete={onDelete}
      onSubmit={(d) => onSave({ title: text(d, 'title'), doneAfter: optionalNumber(d, 'doneAfter') })}
    >
      <Field label="Name">
        <Input
          name="title"
          defaultValue={value?.title}
          required
          maxLength={120}
          placeholder="z. B. Sohle…"
          autoComplete="off"
        />
      </Field>
      <Field label="Fertig nach so vielen erledigten ToDos (leer = alle)">
        <Input name="doneAfter" type="number" inputMode="numeric" min={1} defaultValue={value?.doneAfter} />
      </Field>
    </EditDrawer>
  )
}

// Findet die Technik per Name oder legt sie neu an; leer = keine Verknüpfung.
function techniqueId(name: string, techniques: { id: string; title: string }[]) {
  if (!name) return undefined
  const found = techniques.find((t) => t.title.toLowerCase() === name.toLowerCase())
  if (found) return found.id
  const now = Date.now()
  const id = newId()
  db.techniques.put({ id, title: name.slice(0, 120), note: '', createdAt: now, updatedAt: now })
  return id
}

export function TodoForm({ value, onSave, onDelete, onClose }: FormProps<Omit<Todo, 'id' | 'done'>>) {
  const c = value?.counter
  const techniques = useLiveQuery(() => db.techniques.filter((t) => !t.deleted).toArray(), []) ?? []
  const linked = techniques.find((t) => t.id === value?.technique)
  return (
    <EditDrawer
      title={value ? 'ToDo bearbeiten' : 'Neues ToDo'}
      onClose={onClose}
      onDelete={onDelete}
      onSubmit={(d) =>
        onSave({
          text: text(d, 'text'),
          note: text(d, 'note'),
          technique: techniqueId(text(d, 'technique'), techniques),
          counter: d.get('hasCounter')
            ? {
                value: c?.value ?? 0,
                step: Number(d.get('step')) || 1,
                unit: text(d, 'unit') || 'Reihen',
                target: optionalNumber(d, 'target'),
                countsRows: d.get('countsRows') === 'on',
              }
            : undefined,
        })
      }
    >
      <Field label="Was ist zu tun?">
        <Textarea
          name="text"
          defaultValue={value?.text}
          required
          maxLength={500}
          placeholder="z. B. 3 Reihen glatt rechts…"
        />
      </Field>
      <Field label="Notiz">
        <Textarea name="note" defaultValue={value?.note} maxLength={2000} />
      </Field>
      <Field label="Technik (neuer Name legt sie an)">
        <Input
          key={linked?.id} // die Techniken laden kurz nach dem Öffnen
          name="technique"
          list="techniken"
          defaultValue={linked?.title}
          maxLength={120}
          placeholder="z. B. Zunahme links…"
          autoComplete="off"
        />
        <datalist id="techniken">
          {techniques.map((t) => (
            <option key={t.id} value={t.title} />
          ))}
        </datalist>
      </Field>
      <fieldset className="grid gap-4 rounded-lg border p-3">
        <legend className="px-1 text-sm font-medium">Zähler</legend>
        <CheckField name="hasCounter" label="Dieses ToDo hat einen Zähler" defaultChecked={!!c} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Einheit">
            <Input name="unit" defaultValue={c?.unit ?? 'Reihen'} maxLength={30} autoComplete="off" />
          </Field>
          <Field label="Plus zählt">
            <Input name="step" type="number" inputMode="numeric" min={1} defaultValue={c?.step ?? 1} />
          </Field>
          <Field label="Ziel (optional)">
            <Input name="target" type="number" inputMode="numeric" min={1} defaultValue={c?.target} />
          </Field>
        </div>
        <CheckField
          name="countsRows"
          label="Zählt als Reihen für Kapitel und Projekt"
          defaultChecked={c?.countsRows ?? true}
        />
      </fieldset>
    </EditDrawer>
  )
}

// Nur der Zähler: klein genug, dass es auf kleinen iPhones über die Tastatur passt.
export function CounterForm({ value, onSave, onClose }: FormProps<Counter> & { value: Counter }) {
  return (
    <EditDrawer
      title="Zähler"
      onClose={onClose}
      onSubmit={(d) =>
        onSave({
          ...value,
          value: Number(d.get('value')) || 0,
          target: optionalNumber(d, 'target'),
          step: Number(d.get('step')) || 1,
        })
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <Field label={`Stand (${value.unit})`}>
          <Input name="value" type="number" inputMode="numeric" min={0} defaultValue={value.value} />
        </Field>
        <Field label="Ziel">
          <Input name="target" type="number" inputMode="numeric" min={1} defaultValue={value.target} />
        </Field>
        <Field label="Plus zählt">
          <Input name="step" type="number" inputMode="numeric" min={1} defaultValue={value.step} />
        </Field>
      </div>
    </EditDrawer>
  )
}

function CheckField({
  name,
  label,
  defaultChecked,
}: {
  name: string
  label: string
  defaultChecked: boolean
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Radix-Checkbox ist ein button, das Label schaltet ihn trotzdem
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <Checkbox name={name} defaultChecked={defaultChecked} className="size-6" />
      {label}
    </label>
  )
}

export function YarnForm({ value, onSave, onDelete, onClose }: FormProps<Yarn>) {
  const stash = useLiveQuery(() => db.stash.filter((y) => !y.deleted).toArray(), []) ?? []
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? []
  return (
    <EditDrawer
      title="Garn-Tracker"
      onClose={onClose}
      onDelete={onDelete}
      onSubmit={(d) => {
        // Garn aus dem Vorrat bringt Name, Farbe und Lauflänge mit.
        const picked = stash.find((y) => y.id === d.get('stashId'))
        onSave({
          name: picked?.name ?? text(d, 'name'),
          color: picked?.color ?? text(d, 'color'),
          skeins: Number(d.get('skeins')) || 0,
          used: value?.used ?? 0,
          metersPerSkein: picked?.metersPerSkein ?? optionalNumber(d, 'metersPerSkein'),
          stashId: picked?.id,
        })
      }}
    >
      {stash.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-medium">Garn aus deinem Vorrat</legend>
          {[undefined, ...stash].map((y) => (
            <label
              key={y?.id ?? 'eigenes'}
              className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border-2 bg-card px-3.5 has-checked:border-primary has-checked:bg-accent"
            >
              <span className="flex min-w-0 items-center gap-3">
                <input
                  type="radio"
                  name="stashId"
                  value={y?.id ?? ''}
                  defaultChecked={(value?.stashId ?? undefined) === y?.id}
                  className="size-5 accent-primary"
                />
                <span className="truncate">
                  {y ? [y.name, y.color].filter(Boolean).join(' · ') : 'Anderes Garn'}
                </span>
              </span>
              {y && (
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {Math.max(0, y.skeins - usedOf(y.id, projects)).toLocaleString('de-DE')} frei
                </span>
              )}
            </label>
          ))}
        </fieldset>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Garn (wenn nicht aus dem Vorrat)">
          <Input
            name="name"
            defaultValue={value?.stashId ? '' : value?.name}
            maxLength={80}
            autoComplete="off"
          />
        </Field>
        <Field label="Farbe">
          <Input
            name="color"
            defaultValue={value?.stashId ? '' : value?.color}
            maxLength={80}
            autoComplete="off"
          />
        </Field>
        <Field label="Knäuel für dieses Projekt">
          <Input
            name="skeins"
            type="number"
            inputMode="decimal"
            min={0}
            step={0.5}
            required
            defaultValue={value?.skeins}
          />
        </Field>
        <Field label="Meter je Knäuel">
          <Input
            name="metersPerSkein"
            type="number"
            inputMode="numeric"
            min={1}
            defaultValue={value?.metersPerSkein}
          />
        </Field>
      </div>
    </EditDrawer>
  )
}
