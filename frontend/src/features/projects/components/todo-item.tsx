import type { Todo } from '@strickapp/shared/project'
import { SwipeAction } from 'antd-mobile'
import { Minus, Pencil, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { counterLabel } from '../utils/progress'

// Kontrollpunkte aus dem PDF-Import beginnen so; sie bekommen das goldene Schild wie in der Vorschau.
const check = 'Kontrolle: '

type Props = {
  todo: Todo
  editing: boolean
  onToggle: () => void
  onCount: (direction: 1 | -1) => void
  onEdit: () => void
  onEditCounter: () => void
  onDelete: () => void
  extra?: ReactNode // z. B. Fotos zum Schritt, eingesteckt in src/app
}

export function TodoItem({
  todo,
  editing,
  onToggle,
  onCount,
  onEdit,
  onEditCounter,
  onDelete,
  extra,
}: Props) {
  const id = `todo-${todo.id}`
  const content = (
    <div className="bg-card py-3">
      <div className="flex items-start gap-3">
        <Checkbox
          id={id}
          checked={todo.done}
          onCheckedChange={onToggle}
          className="mt-0.5 size-6 rounded-full"
        />
        <label
          htmlFor={id}
          className={`min-w-0 flex-1 break-words ${todo.done ? 'text-muted-foreground line-through' : ''}`}
        >
          {todo.text.startsWith(check) && (
            <span className="mr-2 inline-block rounded-full bg-highlight-soft px-2 py-0.5 text-xs font-bold text-highlight-foreground no-underline">
              Kontrolle
            </span>
          )}
          {todo.text.startsWith(check) ? todo.text.slice(check.length) : todo.text}
          {todo.note && (
            <span className="mt-1 block whitespace-pre-line text-sm text-muted-foreground no-underline">
              {todo.note}
            </span>
          )}
        </label>
        {editing && (
          <Button variant="ghost" size="icon" aria-label="ToDo bearbeiten" onClick={onEdit}>
            <Pencil aria-hidden />
          </Button>
        )}
      </div>
      {extra && <div className="mt-2 ml-9 grid gap-2 empty:hidden">{extra}</div>}
      {todo.counter && (
        <div className="mt-3 flex items-center gap-3 rounded-full bg-accent p-2">
          <Button
            variant="outline"
            size="icon"
            className="size-12 bg-card"
            aria-label="Eins zurück"
            onClick={() => onCount(-1)}
            disabled={todo.counter.value === 0}
          >
            <Minus aria-hidden />
          </Button>
          <button
            type="button"
            onClick={onEditCounter}
            aria-label={`${counterLabel(todo.counter)}, Zähler ändern`}
            className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full text-lg font-bold tabular-nums"
          >
            <output
              key={todo.counter.value}
              aria-live="polite"
              className="motion-safe:animate-[pop_180ms_ease-out]"
            >
              {counterLabel(todo.counter)}
            </output>
            <Pencil aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </button>
          <Button
            size="icon-lg"
            className="size-16 bg-[radial-gradient(circle_at_35%_30%,color-mix(in_oklab,var(--primary)_70%,white),var(--primary)_70%)] shadow-lg shadow-primary/40"
            aria-label={`Plus ${todo.counter.step} ${todo.counter.unit}`}
            onClick={() => onCount(1)}
          >
            <Plus className="size-8" aria-hidden />
          </Button>
        </div>
      )}
    </div>
  )
  // Wischen nach links zum Bearbeiten oder Löschen; im Bearbeiten-Modus gibt es dafür den Stift.
  return (
    <li>
      {editing ? (
        content
      ) : (
        <SwipeAction
          rightActions={[
            { key: 'edit', text: 'Bearbeiten', color: 'var(--highlight)', onClick: onEdit },
            { key: 'delete', text: 'Löschen', color: 'danger', onClick: onDelete },
          ]}
        >
          {content}
        </SwipeAction>
      )}
    </li>
  )
}
