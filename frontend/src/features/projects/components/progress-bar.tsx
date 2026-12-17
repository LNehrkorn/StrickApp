import type { Project } from '@strickapp/shared/project'
import { Stitches } from '@/components/stitches'
import { chapterProgress, currentChapter, projectProgress, rowsLabel } from '../utils/progress'

export function ProgressBar({ project }: { project: Project }) {
  const percent = projectProgress(project)
  const current = currentChapter(project)
  const position = current ? project.chapters.indexOf(current) + 1 : project.chapters.length
  return (
    <div className="flex items-center gap-3 rounded-[1.25rem] border bg-card px-4 py-2 shadow-[0_8px_24px_-12px] shadow-primary/30">
      <span className="min-w-14 text-2xl font-bold tabular-nums">{percent} %</span>
      <span className="grid min-w-0 flex-1 gap-1 overflow-hidden">
        <span className="truncate text-sm text-muted-foreground tabular-nums">
          {current && `${current.title} ${chapterProgress(current)} % · `}
          {project.chapters.length > 0 && `Kapitel ${position}/${project.chapters.length} · `}
          {rowsLabel(project.rows)}
        </span>
        <Stitches done={percent} total={100} count={18} />
      </span>
    </div>
  )
}
