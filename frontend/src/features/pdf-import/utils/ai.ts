import type { SizeList } from './sizes'
import type { Skeleton } from './suggest'

// Was die KI zurückgibt: Größen und Kapitel mit Abschnitten aus Absatz-Nummern.
export type Plan = {
  sizes?: SizeList[]
  chapters: { title: string; knit: boolean; sections: { title: string; steps: number[] }[] }[]
}

// Der Anfang der PDF (dort stehen meist die Größen) und alle Absätze nummeriert, so wie die KI sie sieht.
// Absätze gekürzt, damit es schnell und günstig bleibt.
export function outline(head: string, chapters: Skeleton[]) {
  let n = 0
  const steps = chapters.map((c) =>
    [
      `# ${c.title}`,
      ...c.parts.flatMap((p) => [
        ...(p.title ? [`## ${p.title}`] : []),
        ...p.texts.map((t) => `[${++n}] ${t.replace(/\s+/g, ' ').slice(0, 200)}`),
      ]),
    ].join('\n'),
  )
  return `ANFANG DER ANLEITUNG:\n${head.slice(0, 4000)}\n\nABSÄTZE:\n${steps.join('\n')}`
}

// Baut die Kapitel nach dem Plan neu; die Texte bleiben, wie die App sie gelesen hat.
// Absätze, die die KI vergisst oder doppelt nennt, gehen nicht verloren, sondern landen in „Weitere Hinweise“.
export function applyPlan(chapters: Skeleton[], plan: Plan): Skeleton[] {
  const all = chapters.flatMap((c) =>
    c.parts.flatMap((p) => p.texts.map((text) => ({ text, part: p.title }))),
  )
  const used = new Set<number>()
  const pick = (n: number) => {
    if (!all[n - 1] || used.has(n)) return []
    used.add(n)
    return [all[n - 1].text]
  }
  const out = plan.chapters.map((c) => ({
    title: c.title.slice(0, 120),
    selected: c.knit,
    parts: c.sections.map((s) => ({ title: s.title.slice(0, 120), texts: s.steps.flatMap(pick) })),
  }))
  const rest = all.filter((_, i) => !used.has(i + 1))
  if (rest.length) {
    const parts = rest.reduce<Skeleton['parts']>((acc, { text, part }) => {
      if (acc.at(-1)?.title === part) acc.at(-1)?.texts.push(text)
      else acc.push({ title: part, texts: [text] })
      return acc
    }, [])
    out.push({ title: 'Weitere Hinweise', selected: false, parts })
  }
  return out
}
