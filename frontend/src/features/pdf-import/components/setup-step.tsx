import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Field } from '@/components/edit-drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Line } from '../utils/lines'
import { findSizeLists } from '../utils/sizes'
import { guessTitle, type Size } from '../utils/suggest'
import { Choice } from './choice'

export type Setup = { title: string; size?: Size; sizeLabel?: string }

type Props = { lines: Line[]; fileName: string; onNext: (setup: Setup) => void }

export function SetupStep({ lines, fileName, onNext }: Props) {
  const lists = findSizeLists(lines.map((l) => l.text))
  // Die letzte Liste ist meist die europäische (z. B. UK, dann EU).
  const [list, setList] = useState(lists.at(-1))
  const [size, setSize] = useState<string>()
  const index = list && size ? list.sizes.indexOf(size) : -1

  return (
    <form
      className="seam grid gap-6 rounded-[1.75rem] border bg-card p-6 shadow-[0_8px_24px_-12px] shadow-primary/30"
      onSubmit={(e) => {
        e.preventDefault()
        const title = String(new FormData(e.currentTarget).get('title')).trim()
        onNext({
          title,
          ...(list &&
            index >= 0 && {
              size: { count: list.sizes.length, index },
              sizeLabel: `${list.label} ${size}`,
            }),
        })
      }}
    >
      <Field label="Name des Projekts">
        <Input
          name="title"
          required
          maxLength={120}
          autoComplete="off"
          defaultValue={guessTitle(lines) || fileName.replace(/\.pdf$/i, '').slice(0, 120)}
        />
      </Field>
      {lists.length > 1 && (
        <Choice
          legend="Größenangabe"
          options={lists.map((l) => l.label)}
          value={list?.label}
          onChange={(label) => setList(lists.find((l) => l.label === label))}
        />
      )}
      {list && <Choice legend="Deine Größe" options={list.sizes} value={size} onChange={setSize} />}
      <Button type="submit" size="lg" disabled={!!list && index < 0}>
        {list && index < 0 ? 'Bitte Größe wählen' : 'Vorschlag ansehen'} <ChevronRight aria-hidden />
      </Button>
    </form>
  )
}
