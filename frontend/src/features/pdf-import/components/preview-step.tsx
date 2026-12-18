import type { Todo } from '@strickapp/shared/project'
import { ChevronLeft, ListPlus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { newId } from '@/lib/db'
import type { DraftChapter } from '../utils/suggest'
import { TranslateBanner } from './translate-banner'

const check = 'Kontrolle: '

type Props = {
  title: string
  subtitle: string
  chapters: DraftChapter[]
  onChange: (chapters: DraftChapter[]) => void
  onBack: () => void
  onSave: () => void
}

export function PreviewStep({ title, subtitle, chapters, onChange, onBack, onSave }: Props) {
  const [tab, setTab] = useState<'suggestion' | 'text'>('suggestion')
  const selected = chapters.filter((c) => c.selected)
  const todoCount = selected.reduce((n, c) => n + c.sections.reduce((m, s) => m + s.todos.length, 0), 0)

  const change = (chapterId: string, mutate: (c: DraftChapter) => void) =>
    onChange(
      chapters.map((c) => {
        if (c.id !== chapterId) return c
        const copy = structuredClone(c)
        mutate(copy)
        return copy
      }),
    )

  const addTodo = (chapterId: string, text: string) => {
    change(chapterId, (c) => {
      c.selected = true
      c.sections[0]?.todos.push({ id: newId(), text: text.slice(0, 500), note: '', done: false })
    })
    toast.success('ToDo übernommen', { description: chapters.find((c) => c.id === chapterId)?.title })
  }

  return (
    <div className="grid gap-4 pb-28">
      <header className="px-1">
        <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight text-balance">{title}</h1>
        <p className="text-muted-foreground tabular-nums">
          {subtitle && `${subtitle} · `}
          {selected.length} Kapitel · {todoCount} ToDos
        </p>
      </header>
      <TranslateBanner chapters={chapters} onChange={onChange} />

      <div role="tablist" className="grid grid-cols-2 rounded-full bg-accent p-1 md:hidden">
        {(['suggestion', 'text'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className="min-h-11 rounded-full font-bold text-muted-foreground aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm"
          >
            {t === 'suggestion' ? 'Vorschlag' : 'Text markieren'}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className={`grid min-w-0 gap-4 ${tab === 'text' ? 'max-md:hidden' : ''}`}>
          {chapters.map((chapter) => (
            <ChapterPreview
              key={chapter.id}
              chapter={chapter}
              onToggle={() =>
                change(chapter.id, (c) => {
                  c.selected = !c.selected
                })
              }
              onRemove={(todoId) => {
                change(chapter.id, (c) => {
                  for (const s of c.sections) s.todos = s.todos.filter((t) => t.id !== todoId)
                })
                toast('ToDo entfernt', { action: { label: 'Rückgängig', onClick: () => onChange(chapters) } })
              }}
            />
          ))}
        </div>
        <TextPanel chapters={chapters} hidden={tab !== 'text'} onAdd={addTodo} />
      </div>

      <div className="fixed inset-x-0 bottom-0 flex justify-center gap-3 bg-gradient-to-t from-background via-background/90 to-transparent px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <Button variant="outline" size="lg" onClick={onBack}>
          <ChevronLeft aria-hidden /> Zurück
        </Button>
        <Button
          size="lg"
          className="px-6 shadow-lg shadow-primary/30"
          onClick={onSave}
          disabled={!selected.length}
        >
          Projekt anlegen
        </Button>
      </div>
    </div>
  )
}

function ChapterPreview({
  chapter,
  onToggle,
  onRemove,
}: {
  chapter: DraftChapter
  onToggle: () => void
  onRemove: (todoId: string) => void
}) {
  const todos = chapter.sections.flatMap((s) => s.todos)
  const id = `chapter-${chapter.id}`
  return (
    <section
      className={`seam min-w-0 rounded-[1.75rem] border bg-card p-5 shadow-[0_8px_24px_-12px] shadow-primary/30 ${chapter.selected ? '' : 'opacity-70'}`}
    >
      <div className="flex min-h-11 items-center gap-3">
        <Checkbox
          id={id}
          checked={chapter.selected}
          onCheckedChange={onToggle}
          className="size-6 rounded-full"
        />
        <label htmlFor={id} className="min-w-0 flex-1">
          <span className="block truncate text-xl font-bold">{chapter.title}</span>
          <span className="block text-sm text-muted-foreground tabular-nums">
            {chapter.selected ? `${todos.length} ToDos` : 'wird nicht übernommen'}
          </span>
        </label>
      </div>
      {chapter.selected && todos.length > 0 && (
        <ul className="mt-3 grid divide-y">
          {chapter.sections.map((section) =>
            section.todos.map((todo, i) => (
              <li key={todo.id} className="grid gap-1 py-3">
                {i === 0 && section.title && <h3 className="font-bold">{section.title}</h3>}
                <TodoPreview todo={todo} onRemove={() => onRemove(todo.id)} />
              </li>
            )),
          )}
        </ul>
      )}
    </section>
  )
}

function TodoPreview({ todo, onRemove }: { todo: Todo; onRemove: () => void }) {
  const isCheck = todo.text.startsWith(check)
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1 break-words">
        {isCheck && (
          <span className="mr-2 inline-block rounded-full bg-highlight-soft px-2 py-0.5 text-xs font-bold text-highlight-foreground">
            Kontrolle
          </span>
        )}
        {todo.counter && (
          <span className="mr-2 inline-block rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-primary tabular-nums">
            {todo.counter.target} {todo.counter.unit}
          </span>
        )}
        {isCheck ? todo.text.slice(check.length) : todo.text}
        {todo.note && (
          <span className="mt-1 line-clamp-2 block text-sm whitespace-pre-line text-muted-foreground">
            {todo.note}
          </span>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="-my-2 -mr-2 text-muted-foreground"
        aria-label="ToDo entfernen"
        onClick={onRemove}
      >
        <X aria-hidden />
      </Button>
    </div>
  )
}

// Text der Anleitung: markierter Text wird mit einem Tipp ein ToDo im passenden Kapitel.
function TextPanel({
  chapters,
  hidden,
  onAdd,
}: {
  chapters: DraftChapter[]
  hidden: boolean
  onAdd: (chapterId: string, text: string) => void
}) {
  const [marked, setMarked] = useState<{ chapterId: string; text: string }>()

  useEffect(() => {
    // Gemerkt, weil iOS die Markierung beim Tipp auf den Knopf schon wieder aufheben kann.
    const onSelect = () => {
      const selection = document.getSelection()
      const text = selection?.toString().replace(/\s+/g, ' ').trim()
      const chapterId =
        selection?.anchorNode?.parentElement?.closest<HTMLElement>('[data-chapter]')?.dataset.chapter
      if (text && chapterId) setMarked({ chapterId, text })
    }
    document.addEventListener('selectionchange', onSelect)
    return () => document.removeEventListener('selectionchange', onSelect)
  }, [])

  const target = chapters.find((c) => c.id === marked?.chapterId)
  return (
    // Die Naht sitzt außen, gescrollt wird innen, damit kein Text über den Kartenrand läuft.
    <div
      className={`seam min-w-0 overflow-hidden rounded-[1.75rem] border bg-card shadow-[0_8px_24px_-12px] shadow-primary/30 md:sticky md:top-4 ${hidden ? 'max-md:hidden' : ''}`}
    >
      <div className="p-5 md:max-h-[calc(100dvh-8rem)] md:overflow-y-auto">
        <p className="mb-4 text-sm text-muted-foreground">
          Fehlt etwas? Markiere den Text und übernimm ihn als ToDo.
        </p>
        {chapters
          .filter((c) => c.selected)
          .map((chapter) => (
            <section key={chapter.id} data-chapter={chapter.id} className="mb-6 break-words">
              <h2 className="mb-2 text-lg font-bold">{chapter.title}</h2>
              {chapter.text.split('\n\n').map((paragraph, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: der Text ändert sich nicht
                <p key={i} className="mb-2 select-text">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
      </div>
      {marked && target && (
        <div className="fixed inset-x-0 bottom-24 z-10 flex justify-center px-4">
          <Button
            size="lg"
            className="max-w-full shadow-lg shadow-primary/30"
            onClick={() => {
              onAdd(target.id, marked.text)
              setMarked(undefined)
              document.getSelection()?.removeAllRanges()
            }}
          >
            <ListPlus aria-hidden />
            <span className="truncate">Als ToDo in „{target.title}“</span>
          </Button>
        </div>
      )}
    </div>
  )
}
