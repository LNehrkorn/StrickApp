import type { StashYarn } from '@strickapp/shared/stash'
import { EditDrawer, Field } from '@/components/edit-drawer'
import { Input } from '@/components/ui/input'

type Value = Pick<StashYarn, 'name' | 'color' | 'skeins' | 'metersPerSkein'>
type Props = { value?: StashYarn; onSave: (value: Value) => void; onDelete?: () => void; onClose: () => void }

export function StashForm({ value, onSave, onDelete, onClose }: Props) {
  return (
    <EditDrawer
      title={value ? 'Garn bearbeiten' : 'Garn hinzufügen'}
      onClose={onClose}
      onDelete={onDelete}
      onSubmit={(d) =>
        onSave({
          name: String(d.get('name')).trim(),
          color: String(d.get('color') ?? '').trim(),
          skeins: Number(d.get('skeins')) || 0,
          metersPerSkein: Number(d.get('metersPerSkein')) || undefined,
        })
      }
    >
      <Field label="Garn">
        <Input
          name="name"
          defaultValue={value?.name}
          required
          maxLength={80}
          placeholder="z. B. Drops Merino Extra Fine…"
          autoComplete="off"
        />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Farbe">
          <Input name="color" defaultValue={value?.color} maxLength={80} autoComplete="off" />
        </Field>
        <Field label="Knäuel">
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
        <Field label="Meter/Knäuel">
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
