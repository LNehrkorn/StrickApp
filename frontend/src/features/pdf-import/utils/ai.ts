import type { Todo } from '@strickapp/shared/project'
import { newId } from '@/lib/db'
import type { DraftChapter } from './suggest'

// Was die KI auf dem Server zurückgibt: Kapitel aus Schritt-Nummern und korrigierte Reihenzahlen.
export type Plan = {
  chapters: { title: string; knit: boolean; steps: number[] }[]
  rows?: Record<string, number>
}

type Step = { todo: Todo; section: string; text: string }

const steps = (chapters: DraftChapter[]): Step[] =>
  chapters.flatMap((c) =>
    c.sections.flatMap((s) => s.todos.map((todo) => ({ todo, section: s.title, text: c.text }))),
  )

// Die gelesenen Schritte nummeriert, so wie die KI sie zu sehen bekommt (Notizen gekürzt, damit es günstig bleibt).
export function outline(chapters: DraftChapter[]) {
  let n = 0
  return chapters
    .map((c) =>
      [
        `# ${c.title}`,
        ...c.sections.flatMap((s) => [
          ...(s.title ? [`## ${s.title}`] : []),
          ...s.todos.map((t) => {
            const rows = t.counter?.target ? ` (${t.counter.target} ${t.counter.unit})` : ''
            const note = t.note ? ` | ${t.note.replace(/\s+/g, ' ').slice(0, 300)}` : ''
            return `[${++n}]${rows} ${t.text}${note}`
          }),
        ]),
      ].join('\n'),
    )
    .join('\n')
}

const counter = (todo: Todo, rows: number) =>
  rows
    ? {
        value: 0,
        step: 1,
        countsRows: true,
        unit: /\b(Runden?|Rde?n?|Rnds?|rounds?)\b/i.test(`${todo.text} ${todo.note}`) ? 'Runden' : 'Reihen',
        ...todo.counter,
        target: rows,
      }
    : undefined

// Baut die Kapitel nach dem Plan neu; Texte und Unterkapitel bleiben, wie die App sie gelesen hat.
// Schritte, die die KI vergisst oder doppelt nennt, landen nicht verloren, sondern in „Weitere Hinweise“.
export function applyPlan(chapters: DraftChapter[], plan: Plan): DraftChapter[] {
  const all = steps(chapters)
  const used = new Set<number>()
  const build = (title: string, selected: boolean, picked: Step[]): DraftChapter => {
    const sections: DraftChapter['sections'] = []
    for (const { todo, section } of picked) {
      if (sections.at(-1)?.title !== section || !sections.length)
        sections.push({ id: newId(), title: section, todos: [] })
      sections.at(-1)?.todos.push(todo)
    }
    return {
      id: newId(),
      title: title.slice(0, 120),
      rows: 0,
      sections,
      selected,
      text: [...new Set(picked.map((s) => s.text))].join('\n\n'),
    }
  }
  const out = plan.chapters.map((c) => {
    const picked = c.steps.flatMap((n) => {
      const step = all[n - 1]
      if (!step || used.has(n)) return []
      used.add(n)
      const rows = plan.rows?.[n]
      if (rows === undefined) return [step]
      const { counter: _, ...todo } = step.todo
      const fixed = counter(step.todo, rows)
      return [{ ...step, todo: fixed ? { ...todo, counter: fixed } : todo }]
    })
    return build(c.title, c.knit, picked)
  })
  const rest = all.filter((_, i) => !used.has(i + 1))
  if (rest.length) out.push(build('Weitere Hinweise', false, rest))
  return out.filter((c) => c.sections.length)
}

// Woran man sieht, dass die Regeln eine Anleitung nicht gut verstanden haben; nur dann fragt die App die KI.
// Grenzen an echten Anleitungen gemessen: dort höchstens 12 Schritte pro Abschnitt und 142 Wörter pro Schritt.
export function unsure(chapters: DraftChapter[]) {
  const selected = chapters.filter((c) => c.selected)
  const sections = selected.flatMap((c) => c.sections)
  const todos = sections.flatMap((s) => s.todos)
  return (
    selected.length < 2 ||
    !todos.some((t) => t.counter) ||
    sections.some((s) => s.todos.length > 20) ||
    todos.some((t) => `${t.text} ${t.note}`.split(/\s+/).length > 200)
  )
}
