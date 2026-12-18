import type { Project, Todo } from '@strickapp/shared/project'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useWebHaptics } from 'web-haptics/react'
import { Button } from '@/components/ui/button'
import { YarnIcon } from '@/components/yarn-icon'
import { YarnLine } from '@/components/yarn-line'
import { useWakeLock } from '@/hooks/use-wake-lock'
import { db, newId, update } from '@/lib/db'
import {
  type Change,
  count,
  currentChapter,
  duplicate,
  editCounter,
  sidesOf,
  toggle,
} from '../utils/progress'
import { ChapterCard } from './chapter-card'
import { ChapterForm, CounterForm, TitleForm, TodoForm, YarnForm } from './forms'
import { ProgressBar } from './progress-bar'
import { TodoItem } from './todo-item'
import { YarnCard } from './yarn-card'

type Editing =
  | { kind: 'chapter'; chapterId?: string }
  | { kind: 'section'; chapterId: string; sectionId?: string }
  | { kind: 'todo'; chapterId: string; sectionId: string; todoId?: string }
  | { kind: 'counter'; todo: Todo }
  | { kind: 'yarn' }

type Props = {
  id: string
  // Teile anderer Funktionen (Anleitung als PDF, Fotos), eingesteckt in src/app.
  actions?: (project: Project) => ReactNode
  todoExtra?: (todo: Todo, editing: boolean, change: (mutate: (todo: Todo) => void) => void) => ReactNode
}

export function ProjectView({ id, actions, todoExtra }: Props) {
  const project = useLiveQuery(() => db.projects.get(id).then((p) => p ?? null), [id])
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<Editing>()
  const [side, setSide] = useState(() => localStorage.getItem(`side.${id}`))
  const { trigger } = useWebHaptics()
  const navigate = useNavigate()
  useWakeLock(!editing)
  // Beim Öffnen gleich zum aktuellen Kapitel springen, damit man nicht erst scrollen muss.
  const currentId = project ? currentChapter(project)?.id : undefined
  // biome-ignore lint/correctness/useExhaustiveDependencies: nur beim Öffnen des Projekts, nicht bei jedem Kapitelwechsel
  useEffect(() => {
    if (currentId && currentId !== project?.chapters[0]?.id)
      document.getElementById(`kapitel-${currentId}`)?.scrollIntoView({ block: 'start' })
  }, [id, !!project])

  if (project === undefined) return null
  if (project === null || project.deleted) return <p className="p-8">Dieses Projekt gibt es nicht (mehr).</p>

  const current = currentChapter(project)
  const sides = editing ? [] : sidesOf(project)
  const shownSide = sides.includes(side ?? '') ? side : sides[0]
  const pickSide = (s: string) => {
    localStorage.setItem(`side.${id}`, s)
    setSide(s)
  }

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
  // Liest frisch aus der Datenbank, weil die Änderung (z. B. ein Foto) erst später fertig sein kann.
  const changeTodo = (todoId: string) => async (mutate: (todo: Todo) => void) => {
    const fresh = await db.projects.get(id)
    if (!fresh) return
    update(fresh, (p) => {
      const todo = p.chapters.flatMap((c) => c.sections.flatMap((s) => s.todos)).find((t) => t.id === todoId)
      if (todo) mutate(todo)
    })
  }
  const removeTodo = (chapterId: string, sectionId: string, todoId: string) =>
    removeWithUndo('ToDo', (p) => {
      const section = sectionOf(p, chapterId, sectionId)
      if (section) section.todos = section.todos.filter((t) => t.id !== todoId)
    })

  return (
    <main className="mx-auto grid max-w-3xl gap-4 p-4 pb-24 sm:p-8">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight break-words text-balance sm:text-[2.125rem]">
            {project.title}
          </h1>
          <YarnLine />
        </div>
        <Button
          variant={editing ? 'default' : 'outline'}
          className="mt-1"
          onClick={() => setEditing(!editing)}
        >
          {editing ? <Check aria-hidden /> : <Pencil aria-hidden />}
          {editing ? 'Fertig' : 'Bearbeiten'}
        </Button>
      </header>
      {actions && <div className="flex flex-wrap gap-2 empty:hidden">{actions(project)}</div>}
      <YarnCard project={project} />

      {/* Bleibt beim Scrollen oben: Gesamtstand und welche Seite gerade dran ist. */}
      <div className="sticky top-0 z-10 -mx-4 grid gap-2 bg-background/85 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur-md sm:-mx-8 sm:px-8">
        {!(project.finished && project.chapters.length === 0) && <ProgressBar project={project} />}
        {sides.length > 1 && (
          <div
            role="tablist"
            aria-label="Ich stricke gerade"
            className="flex gap-1 rounded-full border bg-accent p-1"
          >
            {sides.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={s === shownSide}
                onClick={() => pickSide(s)}
                className="min-h-11 min-w-0 flex-1 truncate rounded-full px-3 font-semibold text-muted-foreground transition-[background-color,color,box-shadow] duration-200 aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {project.chapters.length === 0 && !editing && !project.finished && (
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
          visible={(s) => !s.title || !sides.includes(s.title) || s.title === shownSide}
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
              extra={todoExtra?.(todo, editing, changeTodo(todo.id))}
            />
          )}
        />
      ))}

      {editing && (
        <>
          <Button variant="outline" size="lg" onClick={() => setForm({ kind: 'chapter' })}>
            <Plus aria-hidden /> Kapitel hinzufügen
          </Button>
          <Button variant="outline" size="lg" className="mt-4" onClick={() => setForm({ kind: 'yarn' })}>
            <YarnIcon className="size-5" /> {project.yarn ? 'Garn bearbeiten' : 'Garn-Tracker einschalten'}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              const copy = duplicate(project, newId)
              db.projects.put(copy)
              setEditing(false)
              navigate(`/p/${copy.id}`)
              toast.success('Kopie angelegt', {
                description: 'Alle Haken und Zähler stehen wieder auf null.',
              })
            }}
          >
            <Copy aria-hidden /> Projekt duplizieren
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="border-destructive text-destructive"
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
      {form?.kind === 'yarn' && (
        <YarnForm
          value={project.yarn}
          onClose={() => setForm(undefined)}
          onDelete={
            project.yarn
              ? () =>
                  update(project, (p) => {
                    p.yarn = undefined
                  })
              : undefined
          }
          onSave={(yarn) =>
            update(project, (p) => {
              p.yarn = yarn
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
