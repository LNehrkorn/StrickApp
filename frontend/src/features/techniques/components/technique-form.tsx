import type { Technique } from '@strickapp/shared/technique'
import { EditDrawer, Field } from '@/components/edit-drawer'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

type Props = {
  value?: Technique
  onSave: (value: Pick<Technique, 'title' | 'note'>) => void
  onDelete?: () => void
  onClose: () => void
}

export function TechniqueForm({ value, onSave, onDelete, onClose }: Props) {
  return (
    <EditDrawer
      title={value ? 'Technik bearbeiten' : 'Neue Technik'}
      onClose={onClose}
      onDelete={onDelete}
      onSubmit={(d) =>
        onSave({ title: String(d.get('title')).trim(), note: String(d.get('note') ?? '').trim() })
      }
    >
      <Field label="Name">
        <Input
          name="title"
          defaultValue={value?.title}
          required
          maxLength={120}
          placeholder="z. B. Zunahme links (Zun-li)…"
          autoComplete="off"
        />
      </Field>
      <Field label="So geht's">
        <Textarea
          name="note"
          defaultValue={value?.note}
          maxLength={5000}
          rows={6}
          placeholder="Was hast du gemacht, worauf musst du achten?"
        />
      </Field>
    </EditDrawer>
  )
}
