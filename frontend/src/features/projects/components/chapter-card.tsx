import type { Chapter, Todo } from '@strickapp/shared/project'
import { CircleCheck, Pencil, Plus } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Button } from '@/components/ui/button'
import { isChapterDone, isSectionDone, rowsLabel, todosOf } from '../utils/progress'

type Props = {
  chapter: Chapter
  current: boolean
  editing: boolean
  onEdit: () => void
  onAddSection: () => void
  onEditSection: (sectionId: string) => void
  onAddTodo: (sectionId: string) => void
  renderTodo: (todo: Todo, sectionId: string) => ReactNode
}

export function ChapterCard({
  chapter,
  current,
  editing,
  onEdit,
  onAddSection,
  onEditSection,
  onAddTodo,
  renderTodo,
}: Props) {
  const done = isChapterDone(chapter)
  const todos = todosOf(chapter)
  const needed = Math.min(chapter.doneAfter ?? todos.length, todos.length)
  // Mehrere benannte Unterabschnitte (z. B. linker und rechter Fuß): immer nur einen zeigen, anfangs den ersten offenen.
  const named = chapter.sections.filter((s) => s.title)
  const tabs = !editing && named.length > 1 && named.length === chapter.sections.length
  const [picked, setPicked] = useState<string>()
  const shown = picked ?? (named.find((s) => !isSectionDone(s)) ?? named[0])?.id
  return (
    <details
      open={current || editing}
      className={`group seam rounded-[1.75rem] border bg-card p-5 shadow-[0_8px_24px_-12px] shadow-primary/30 ${current ? 'border-highlight ring-4 ring-highlight/20' : ''}`}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className={`text-xl font-bold break-words text-balance ${done ? 'text-muted-foreground' : ''}`}>
            {chapter.title}
          </h2>
          <p className="text-sm text-muted-foreground tabular-nums">
            {done
              ? 'fertig'
              : todos.length > 0 && `${todos.filter((t) => t.done).length} von ${needed} ToDos`}
            {(done || todos.length > 0) && ' · '}
            {rowsLabel(chapter.rows)}
          </p>
        </div>
        {done && <CircleCheck className="size-6 shrink-0 text-primary" aria-label="Fertig" />}
        {current && (
          <span className="rounded-full bg-highlight-soft px-3 py-1 text-sm font-bold text-highlight-foreground">
            Aktuell
          </span>
        )}
        {editing && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Kapitel bearbeiten"
            onClick={(e) => {
              e.preventDefault() // sonst klappt das Kapitel zu
              onEdit()
            }}
          >
            <Pencil aria-hidden />
          </Button>
        )}
      </summary>
      <div className="mt-3 grid gap-4">
        {todos.length === 0 && !editing && <p className="text-sm text-muted-foreground">Noch keine ToDos.</p>}
        {tabs && (
          <div role="tablist" aria-label="Unterabschnitt" className="flex gap-1 rounded-full bg-accent p-1">
            {named.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={s.id === shown}
                onClick={() => setPicked(s.id)}
                className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 font-semibold text-muted-foreground aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm"
              >
                {isSectionDone(s) && (
                  <CircleCheck aria-label="fertig" className="size-4 shrink-0 text-primary" />
                )}
                <span className="truncate">{s.title}</span>
              </button>
            ))}
          </div>
        )}
        {chapter.sections
          .filter((s) => !tabs || s.id === shown)
          .map((section) => (
            <section key={section.id} className="grid gap-2">
              {section.title && !tabs && (
                <div className="flex items-center gap-2">
                  {isSectionDone(section) && (
                    <CircleCheck className="size-5 shrink-0 text-primary" aria-label="Abschnitt fertig" />
                  )}
                  <h3 className="flex-1 font-bold">{section.title}</h3>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {section.todos.filter((t) => t.done).length}/{section.todos.length}
                  </span>
                  {editing && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Unterabschnitt bearbeiten"
                      onClick={() => onEditSection(section.id)}
                    >
                      <Pencil aria-hidden />
                    </Button>
                  )}
                </div>
              )}
              <ul className="divide-y border-t">{section.todos.map((t) => renderTodo(t, section.id))}</ul>
              {editing && (
                <Button variant="outline" onClick={() => onAddTodo(section.id)}>
                  <Plus aria-hidden /> ToDo hinzufügen
                </Button>
              )}
            </section>
          ))}
        {editing && (
          <Button variant="ghost" onClick={onAddSection}>
            <Plus aria-hidden /> Unterabschnitt hinzufügen
          </Button>
        )}
      </div>
    </details>
  )
}
