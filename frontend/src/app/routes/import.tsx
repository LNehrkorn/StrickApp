import { ChevronLeft } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { YarnLine } from '@/components/yarn-line'
import { ImportFlow } from '@/features/pdf-import/components/import-flow'

export function ImportRoute() {
  const navigate = useNavigate()
  return (
    <>
      <Link to="/" className="inline-flex min-h-11 items-center gap-1 px-3 pt-2 font-semibold">
        <ChevronLeft aria-hidden className="size-5" /> Projekte
      </Link>
      <main className="mx-auto grid max-w-3xl gap-4 p-4 sm:p-8 md:max-w-6xl">
        <header className="px-1">
          <p className="text-sm font-bold tracking-wide text-muted-foreground uppercase">
            Anleitung importieren
          </p>
          <YarnLine />
        </header>
        <ImportFlow onDone={(id) => navigate(`/p/${id}`, { replace: true })} />
      </main>
    </>
  )
}
