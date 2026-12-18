import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { YarnLine } from '@/components/yarn-line'
import { StashList } from '@/features/yarn-stash/components/stash-list'

export function StashRoute() {
  return (
    <>
      <Link to="/" className="inline-flex min-h-11 items-center gap-1 px-3 pt-2 font-semibold">
        <ChevronLeft aria-hidden className="size-5" /> Projekte
      </Link>
      <main className="mx-auto max-w-3xl p-4 sm:p-8">
        <header className="mb-4 px-1">
          <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight">Mein Garn</h1>
          <YarnLine />
          <p className="mt-2 text-muted-foreground">
            Dein Vorrat. Was du in Projekten verstrickst, wird automatisch abgezogen.
          </p>
        </header>
        <StashList />
      </main>
    </>
  )
}
