import type { Project } from '@strickapp/shared/project'
import { Stitches } from '@/components/stitches'
import { chapterProgress, currentChapter, projectProgress, rowsLabel } from '../utils/progress'

// Bleibt beim Scrollen oben stehen, damit der Gesamtstand immer sichtbar ist.
export function ProgressBar({ project }: { project: Project }) {
  const percent = projectProgress(project)
  const current = currentChapter(project)
  const position = current ? project.chapters.indexOf(current) + 1 : project.chapters.length
  return (
    <div className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-10 flex items-center gap-3 rounded-[1.25rem] border bg-card/90 px-4 py-2.5 shadow-[0_8px_24px_-12px] shadow-primary/30 backdrop-blur-md">
      <span className="min-w-14 text-2xl font-bold tabular-nums">{percent} %</span>
      <span className="grid min-w-0 flex-1 gap-1 overflow-hidden">
        <span className="text-sm text-muted-foreground tabular-nums">
          {current && `${current.title} ${chapterProgress(current)} % · `}
          {project.chapters.length > 0 && `Kapitel ${position} von ${project.chapters.length} · `}
          {rowsLabel(project.rows)} gesamt
        </span>
        <Stitches done={percent} total={100} count={18} />
      </span>
    </div>
  )
}
