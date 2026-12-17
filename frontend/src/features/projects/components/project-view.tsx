import type { Project, Todo } from '@strickapp/shared/project'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useWebHaptics } from 'web-haptics/react'
import { Button } from '@/components/ui/button'
import { YarnLine } from '@/components/yarn-line'
import { useWakeLock } from '@/hooks/use-wake-lock'
import { db, newId, update } from '@/lib/db'
import { type Change, count, currentChapter, editCounter, toggle } from '../utils/progress'
import { ChapterCard } from './chapter-card'
import { ChapterForm, CounterForm, TitleForm, TodoForm } from './forms'
import { ProgressBar } from './progress-bar'
import { TodoItem } from './todo-item'

type Editing =
  | { kind: 'chapter'; chapterId?: string }
  | { kind: 'section'; chapterId: string; sectionId?: string }
  | { kind: 'todo'; chapterId: string; sectionId: string; todoId?: string }
  | { kind: 'counter'; todo: Todo }

export function ProjectView({ id }: { id: string }) {
  const project = useLiveQuery(() => db.projects.get(id).then((p) => p ?? null), [id])
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<Editing>()
  const { trigger } = useWebHaptics()
  const navigate = useNavigate()
  useWakeLock(!editing)

  if (project === undefined) return null
  if (project === null || project.deleted) return <p className="p-8">Dieses Projekt gibt es nicht (mehr).</p>

  const current = currentChapter(project)

  const apply = ({ project: next, finished, next: upcoming }: Change) => {
    db.projects.put(next)
    if (!finished) return trigger('light')
    trigger('success')
    toast.success(`Kapitel „${finished.title}“ ist fertig!`, {
      description: upcoming ? `Weiter mit „${upcoming.title}“.` : 'Alle Kapitel geschafft.',
    })
  }

  const removeWithUndo = (label: string, mutate: (p: Project) => void) => {
    update(project, mutate)
    toast(`${label} gelöscht`, { action: { label: 'Rückgängig', onClick: () => update(project, () => {}) } })
  }

  const chapterOf = (p: Project, chapterId: string) => p.chapters.find((c) => c.id === chapterId)
  const sectionOf = (p: Project, chapterId: string, sectionId: string) =>
    chapterOf(p, chapterId)?.sections.find((s) => s.id === sectionId)
  const removeTodo = (chapterId: string, sectionId: string, todoId: string) =>
    removeWithUndo('ToDo', (p) => {
      const section = sectionOf(p, chapterId, sectionId)
      if (section) section.todos = section.todos.filter((t) => t.id !== todoId)
    })

  return (
    <main className="mx-auto grid max-w-3xl gap-4 p-4 pb-24 sm:p-8">
      <ProgressBar project={project} />
      <header className="grid gap-2">
        <Button
          variant={editing ? 'default' : 'outline'}
          className="justify-self-end"
          onClick={() => setEditing(!editing)}
        >
          {editing ? <Check aria-hidden /> : <Pencil aria-hidden />}
          {editing ? 'Fertig' : 'Bearbeiten'}
        </Button>
        <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight break-words text-balance">
          {project.title}
        </h1>
        <YarnLine />
      </header>

      {project.chapters.length === 0 && !editing && (
        <p className="text-muted-foreground">
          Noch keine Kapitel. Tippe auf „Bearbeiten“, um die Anleitung anzulegen.
        </p>
      )}

      {project.chapters.map((chapter) => (
        <ChapterCard
          key={chapter.id}
          chapter={chapter}
          current={chapter.id === current?.id}
          editing={editing}
          onEdit={() => setForm({ kind: 'chapter', chapterId: chapter.id })}
          onAddSection={() => setForm({ kind: 'section', chapterId: chapter.id })}
          onEditSection={(sectionId) => setForm({ kind: 'section', chapterId: chapter.id, sectionId })}
          onAddTodo={(sectionId) => setForm({ kind: 'todo', chapterId: chapter.id, sectionId })}
          renderTodo={(todo, sectionId) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              editing={editing}
              onToggle={() => apply(toggle(project, todo.id))}
              onCount={(direction) => apply(count(project, todo.id, direction))}
              onEdit={() => setForm({ kind: 'todo', chapterId: chapter.id, sectionId, todoId: todo.id })}
              onEditCounter={() => setForm({ kind: 'counter', todo })}
              onDelete={() => removeTodo(chapter.id, sectionId, todo.id)}
            />
          )}
        />
      ))}

      {editing && (
        <>
          <Button variant="outline" size="lg" onClick={() => setForm({ kind: 'chapter' })}>
            <Plus aria-hidden /> Kapitel hinzufügen
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="mt-4 border-destructive text-destructive"
            onClick={() => {
              removeWithUndo(`„${project.title}“`, (p) => {
                p.deleted = true
              })
              navigate('/')
            }}
          >
            <Trash2 aria-hidden /> Projekt löschen
          </Button>
        </>
      )}

      {form?.kind === 'chapter' && (
        <ChapterForm
          value={form.chapterId ? chapterOf(project, form.chapterId) : undefined}
          onClose={() => setForm(undefined)}
          onDelete={
            form.chapterId
              ? () =>
                  removeWithUndo('Kapitel', (p) => {
                    p.chapters = p.chapters.filter((c) => c.id !== form.chapterId)
                  })
              : undefined
          }
          onSave={(value) =>
            update(project, (p) => {
              const chapter = form.chapterId && chapterOf(p, form.chapterId)
              if (chapter) Object.assign(chapter, value)
              else
                p.chapters.push({
                  id: newId(),
                  rows: 0,
                  sections: [{ id: newId(), title: '', todos: [] }],
                  ...value,
                })
            })
          }
        />
      )}

      {form?.kind === 'section' && (
        <TitleForm
          heading={form.sectionId ? 'Unterabschnitt bearbeiten' : 'Neuer Unterabschnitt'}
          label="Name"
          value={form.sectionId ? sectionOf(project, form.chapterId, form.sectionId)?.title : undefined}
          onClose={() => setForm(undefined)}
          onDelete={
            form.sectionId
              ? () =>
                  removeWithUndo('Unterabschnitt', (p) => {
                    const chapter = chapterOf(p, form.chapterId)
                    if (chapter) chapter.sections = chapter.sections.filter((s) => s.id !== form.sectionId)
                  })
              : undefined
          }
          onSave={(title) =>
            update(project, (p) => {
              const section = form.sectionId && sectionOf(p, form.chapterId, form.sectionId)
              if (section) section.title = title
              else chapterOf(p, form.chapterId)?.sections.push({ id: newId(), title, todos: [] })
            })
          }
        />
      )}

      {form?.kind === 'todo' && (
        <TodoForm
          value={sectionOf(project, form.chapterId, form.sectionId)?.todos.find((t) => t.id === form.todoId)}
          onClose={() => setForm(undefined)}
          onDelete={
            form.todoId ? () => removeTodo(form.chapterId, form.sectionId, form.todoId ?? '') : undefined
          }
          onSave={(value) =>
            update(project, (p) => {
              const section = sectionOf(p, form.chapterId, form.sectionId)
              const todo = section?.todos.find((t) => t.id === form.todoId)
              if (todo) Object.assign(todo, value)
              else section?.todos.push({ id: newId(), done: false, ...value })
            })
          }
        />
      )}
      {form?.kind === 'counter' && form.todo.counter && (
        <CounterForm
          value={form.todo.counter}
          onClose={() => setForm(undefined)}
          onSave={(next) => apply(editCounter(project, form.todo.id, () => next))}
        />
      )}
    </main>
  )
}
