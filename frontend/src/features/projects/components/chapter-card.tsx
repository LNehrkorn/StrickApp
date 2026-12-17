import type { Chapter, Section, Todo } from '@strickapp/shared/project'
import { CircleCheck, Pencil, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { isChapterDone, isSectionDone, rowGoal, rowGoalLabel, rowsLabel, todosOf } from '../utils/progress'

type Props = {
  chapter: Chapter
  current: boolean
  editing: boolean
  onEdit: () => void
  onAddSection: () => void
  onEditSection: (sectionId: string) => void
  onAddTodo: (sectionId: string) => void
  renderTodo: (todo: Todo, sectionId: string) => ReactNode
  // Blendet die Unterabschnitte der anderen Seite aus (Links/Rechts-Umschalter im Projekt).
  visible: (section: Section) => boolean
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
  visible,
}: Props) {
  const done = isChapterDone(chapter)
  const todos = todosOf(chapter)
  const needed = Math.min(chapter.doneAfter ?? todos.length, todos.length)
  // Bei Links/Rechts zählt nur die gewählte Seite.
  const goal = rowGoal(chapter.sections.filter(visible).flatMap((s) => s.todos))
  return (
    <details
      id={`kapitel-${chapter.id}`}
      open={current || editing}
      className={`group seam scroll-mt-28 rounded-[1.75rem] border bg-card p-5 shadow-[0_8px_24px_-12px] shadow-primary/30 ${current ? 'border-highlight ring-4 ring-highlight/20' : ''}`}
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
            {goal.total > 0 && !done ? rowGoalLabel(goal) : rowsLabel(chapter.rows)}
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
        {chapter.sections.filter(visible).map((section) => (
          <section key={section.id} className="grid gap-2">
            {section.title && (
              <div className="flex items-center gap-2">
                {isSectionDone(section) && (
                  <CircleCheck className="size-5 shrink-0 text-primary" aria-label="Abschnitt fertig" />
                )}
                <h3 className="flex-1 font-bold">{section.title}</h3>
                <span className="text-right text-sm text-muted-foreground tabular-nums">
                  {rowGoal(section.todos).total > 0
                    ? rowGoalLabel(rowGoal(section.todos))
                    : `${section.todos.filter((t) => t.done).length}/${section.todos.length}`}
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
