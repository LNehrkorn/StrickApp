import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { YarnLine } from '@/components/yarn-line'
import { Photo } from '@/features/photos/components/photo'
import { TechniqueList } from '@/features/techniques/components/technique-list'
import { TechniquePhotos } from '../technique-photos'

export function TechniquesRoute() {
  return (
    <>
      <Link to="/" className="inline-flex min-h-11 items-center gap-1 px-3 pt-2 font-semibold">
        <ChevronLeft aria-hidden className="size-5" /> Projekte
      </Link>
      <main className="mx-auto max-w-3xl p-4 sm:p-8">
        <header className="mb-4 px-1">
          <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight">Meine Techniken</h1>
          <YarnLine />
          <p className="mt-2 text-muted-foreground">
            Wie hast du es letztes Mal gemacht? Notizen und Fotos für das nächste Mal.
          </p>
        </header>
        <TechniqueList
          cover={(t) => t.photos?.[0] && <Photo id={t.photos[0]} />}
          photos={(t) => <TechniquePhotos technique={t} />}
        />
      </main>
    </>
  )
}
