import type { Chapter, Counter, Project, Section, Todo } from '@strickapp/shared/project'

export const todosOf = (chapter: Chapter) => chapter.sections.flatMap((s) => s.todos)

// Wie viele ToDos ein Kapitel braucht und wie viele davon (höchstens) erledigt sind.
function chapterCount(chapter: Chapter) {
  const todos = todosOf(chapter)
  const needed = Math.min(chapter.doneAfter ?? todos.length, todos.length)
  return { needed, done: Math.min(todos.filter((t) => t.done).length, needed) }
}

export function isChapterDone(chapter: Chapter) {
  const { needed, done } = chapterCount(chapter)
  return needed > 0 && done >= needed
}

export const isSectionDone = (section: Section) =>
  section.todos.length > 0 && section.todos.every((t) => t.done)

// Fortschritt in Prozent: erledigte ToDos, die die Kapitel zum Fertigwerden brauchen.
function percent(chapters: Chapter[]) {
  const counts = chapters.map(chapterCount)
  const needed = counts.reduce((sum, c) => sum + c.needed, 0)
  return needed ? Math.round((counts.reduce((sum, c) => sum + c.done, 0) / needed) * 100) : 0
}

export const projectProgress = (project: Project) => percent(project.chapters)
export const chapterProgress = (chapter: Chapter) => percent([chapter])

export const currentChapter = (project: Project) => project.chapters.find((c) => !isChapterDone(c))

export type Change = { project: Project; finished?: Chapter; next?: Chapter }

// Ändert eine Kopie des Projekts und meldet, ob dabei ein Kapitel fertig geworden ist.
function changeTodo(
  project: Project,
  todoId: string,
  mutate: (todo: Todo, chapter: Chapter, p: Project) => void,
) {
  const p = structuredClone(project)
  const index = p.chapters.findIndex((c) => todosOf(c).some((t) => t.id === todoId))
  const chapter = p.chapters[index]
  if (!chapter) return { project }
  const wasDone = isChapterDone(chapter)
  mutate(todosOf(chapter).find((t) => t.id === todoId) as Todo, chapter, p)
  p.updatedAt = Date.now()
  if (wasDone || !isChapterDone(chapter)) return { project: p }
  return { project: p, finished: chapter, next: p.chapters.slice(index + 1).find((c) => !isChapterDone(c)) }
}

export function count(project: Project, todoId: string, direction: 1 | -1): Change {
  return editCounter(project, todoId, (c) => ({ value: c.value + direction * c.step }))
}

// Ändert einen Zähler direkt (Stand, Ziel, Schritt); Kapitel- und Projektreihen laufen um die Differenz mit.
export function editCounter(
  project: Project,
  todoId: string,
  next: (c: Counter) => Partial<Counter>,
): Change {
  return changeTodo(project, todoId, (todo, chapter, p) => {
    if (!todo.counter) return
    setValue(todo, chapter, p, next(todo.counter))
    if (todo.counter.target) todo.done = todo.counter.value >= todo.counter.target
  })
}

function setValue(todo: Todo, chapter: Chapter, p: Project, next: Partial<Counter>) {
  const c = todo.counter
  if (!c) return
  const before = c.value
  Object.assign(c, next)
  c.value = Math.max(0, c.value)
  if (c.countsRows) {
    chapter.rows = Math.max(0, chapter.rows + c.value - before)
    p.rows = Math.max(0, p.rows + c.value - before)
  }
}

export function toggle(project: Project, todoId: string): Change {
  return changeTodo(project, todoId, (todo, chapter, p) => {
    todo.done = !todo.done
    // Abhaken ohne Zählen (kleine Schritte): der Zähler springt aufs Ziel, die Reihen zählen mit.
    const target = todo.counter?.target
    if (todo.done && target && (todo.counter?.value ?? 0) < target)
      setValue(todo, chapter, p, { value: target })
  })
}

export function counterLabel(c: Counter) {
  return c.target ? `${c.value}/${c.target} ${c.unit}` : `${c.value} ${c.unit}`
}

export const rowsLabel = (n: number) => `${n} ${n === 1 ? 'Reihe' : 'Reihen'}`

const sideWord = /\b(link|recht|left|right)/i

// Seiten wie „Linker Fuß“/„Rechter Fuß“: Titel, die sich im Kapitel abwechseln (Import) oder links/rechts heißen.
export function sidesOf(project: Project) {
  return [
    ...new Set(
      project.chapters.flatMap((c) => {
        const all = c.sections.map((s) => s.title).filter(Boolean)
        const titles = [...new Set(all)]
        const sided = all.length > titles.length || titles.filter((t) => sideWord.test(t)).length > 1
        return titles.length > 1 && sided ? titles : []
      }),
    ),
  ]
}

// Reihen mit Ziel: geschafft und offen (nur Zähler, die als Reihen zählen und ein Ziel haben).
export function rowGoal(todos: Todo[]) {
  let done = 0
  let total = 0
  for (const { counter: c } of todos) {
    if (!c?.countsRows || !c.target) continue
    total += c.target
    done += Math.min(c.value, c.target)
  }
  return { done, total }
}

export const rowGoalLabel = ({ done, total }: { done: number; total: number }) =>
  `${done} von ${total} Reihen · noch ${total - done}`

// Dieselbe Anleitung noch einmal stricken: alles kopiert, aber ohne Haken, Zählerstände und Reihen.
export function duplicate(project: Project, newId: () => string): Project {
  const now = Date.now()
  return {
    ...structuredClone(project),
    id: newId(),
    title: `${project.title} (neu)`.slice(0, 120),
    createdAt: now,
    updatedAt: now,
    rows: 0,
    deleted: undefined,
    photos: undefined, // die Kopie ist ein neuer Anlauf mit eigenen Fotos
    finished: undefined,
    chapters: project.chapters.map((c) => ({
      ...c,
      id: newId(),
      rows: 0,
      sections: c.sections.map((s) => ({
        ...s,
        id: newId(),
        todos: s.todos.map((t) => ({
          ...t,
          id: newId(),
          done: false,
          counter: t.counter && { ...t.counter, value: 0 },
          photos: undefined,
        })),
      })),
    })),
  }
}
