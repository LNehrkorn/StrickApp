import type { Chapter, Counter, Todo } from '@strickapp/shared/project'
import { EditDrawer, Field } from '@/components/edit-drawer'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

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

export function TodoForm({ value, onSave, onDelete, onClose }: FormProps<Omit<Todo, 'id' | 'done'>>) {
  const c = value?.counter
  return (
    <EditDrawer
      title={value ? 'ToDo bearbeiten' : 'Neues ToDo'}
      onClose={onClose}
      onDelete={onDelete}
      onSubmit={(d) =>
        onSave({
          text: text(d, 'text'),
          note: text(d, 'note'),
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
