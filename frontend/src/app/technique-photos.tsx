import type { Technique } from '@strickapp/shared/technique'
import { PhotoStrip } from '@/features/photos/components/photo-strip'
import { changeTechnique } from '@/features/techniques/api/techniques'

// Fotos zur Technik: verbindet die Funktionen Fotos und Techniken.
export function TechniquePhotos({ technique }: { technique: Technique }) {
  return (
    <PhotoStrip
      photos={technique.photos ?? []}
      title={technique.title}
      canAdd
      onChange={(change) =>
        changeTechnique(technique.id, (t) => {
          t.photos = change(t.photos ?? [])
        })
      }
    />
  )
}
