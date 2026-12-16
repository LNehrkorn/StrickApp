import type { Todo } from '@strickapp/shared/project'
import { Minus, Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { counterLabel } from '../utils/progress'

type Props = {
  todo: Todo
  editing: boolean
  onToggle: () => void
  onCount: (direction: 1 | -1) => void
  onEdit: () => void
}

export function TodoItem({ todo, editing, onToggle, onCount, onEdit }: Props) {
  const id = `todo-${todo.id}`
  return (
    <li className="rounded-2xl border bg-card p-3">
      <div className="flex items-start gap-3">
        <Checkbox id={id} checked={todo.done} onCheckedChange={onToggle} className="mt-0.5 size-6" />
        <label
          htmlFor={id}
          className={`min-w-0 flex-1 break-words ${todo.done ? 'text-muted-foreground line-through' : ''}`}
        >
          {todo.text}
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
      {todo.counter && (
        <div className="mt-3 flex items-center gap-3 rounded-full bg-accent p-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Eins zurück"
            onClick={() => onCount(-1)}
            disabled={todo.counter.value === 0}
          >
            <Minus aria-hidden />
          </Button>
          <output aria-live="polite" className="flex-1 text-center text-lg font-semibold tabular-nums">
            {counterLabel(todo.counter)}
          </output>
          <Button
            size="icon-lg"
            className="rounded-full"
            aria-label={`Plus ${todo.counter.step} ${todo.counter.unit}`}
            onClick={() => onCount(1)}
          >
            <Plus className="size-7" aria-hidden />
          </Button>
        </div>
      )}
    </li>
  )
}
