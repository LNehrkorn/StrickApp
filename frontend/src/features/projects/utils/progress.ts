import type { Chapter, Counter, Project, Todo } from '@strickapp/shared/project'

export const todosOf = (chapter: Chapter) => chapter.sections.flatMap((s) => s.todos)

export function isChapterDone(chapter: Chapter) {
  const todos = todosOf(chapter)
  const needed = Math.min(chapter.doneAfter ?? todos.length, todos.length)
  return needed > 0 && todos.filter((t) => t.done).length >= needed
}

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
  return changeTodo(project, todoId, (todo, chapter, p) => {
    const c = todo.counter
    if (!c) return
    const before = c.value
    c.value = Math.max(0, c.value + direction * c.step)
    if (c.countsRows) {
      chapter.rows = Math.max(0, chapter.rows + c.value - before)
      p.rows = Math.max(0, p.rows + c.value - before)
    }
    if (c.target) todo.done = c.value >= c.target
  })
}

export function toggle(project: Project, todoId: string): Change {
  return changeTodo(project, todoId, (todo) => {
    todo.done = !todo.done
  })
}

export function counterLabel(c: Counter) {
  if (c.rapport && c.target) {
    const rapports = Math.ceil(c.target / c.rapport)
    const doneRapports = Math.min(Math.floor(c.value / c.rapport), rapports)
    if (doneRapports === rapports) return `${rapports}/${rapports} Rapporte fertig`
    return `Rapport ${doneRapports + 1}/${rapports} · ${c.value % c.rapport}/${c.rapport} ${c.unit}`
  }
  return c.target ? `${c.value}/${c.target} ${c.unit}` : `${c.value} ${c.unit}`
}

export const rowsLabel = (n: number) => `${n} ${n === 1 ? 'Reihe' : 'Reihen'}`
