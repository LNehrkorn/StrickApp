import type { Technique } from '@strickapp/shared/technique'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { db } from '@/lib/db'
import { changeTechnique } from '../api/techniques'
import { TechniqueForm } from './technique-form'

type Props = {
  id: string
  photos?: (technique: Technique) => ReactNode // Fotostreifen, eingesteckt in src/app
  onClose: () => void
}

// Eine Technik zum Nachlesen, von unten aufgeklappt, damit man im Projekt bleibt.
export function TechniqueSheet({ id, photos, onClose }: Props) {
  const technique = useLiveQuery(() => db.techniques.get(id), [id])
  const usedIn = useLiveQuery(
    () =>
      db.projects
        .filter(
          (p) =>
            !p.deleted &&
            p.chapters.some((c) => c.sections.some((s) => s.todos.some((t) => t.technique === id))),
        )
        .toArray()
        .then((ps) => ps.map((p) => p.title)),
    [id],
  )
  const [editing, setEditing] = useState(false)
  if (!technique) return null

  return (
    <>
      <Drawer open={!editing} onOpenChange={(open) => !open && !editing && onClose()}>
        <DrawerContent>
          <div className="mx-auto grid w-full max-w-lg gap-3 overflow-y-auto px-4">
            <DrawerHeader className="px-0 text-left">
              <DrawerTitle className="text-2xl">{technique.title}</DrawerTitle>
            </DrawerHeader>
            {photos?.(technique)}
            {technique.note ? (
              <p className="whitespace-pre-line">{technique.note}</p>
            ) : (
              <p className="text-muted-foreground">Noch keine Notiz. Tippe auf „Notiz ändern“.</p>
            )}
            {usedIn && usedIn.length > 0 && (
              <p className="text-sm text-muted-foreground">Genutzt in: {usedIn.join(', ')}</p>
            )}
          </div>
          <DrawerFooter className="mx-auto w-full max-w-lg flex-row">
            <Button variant="outline" size="lg" onClick={() => setEditing(true)}>
              <Pencil aria-hidden /> Notiz ändern
            </Button>
            <Button variant="outline" size="lg" className="ml-auto" onClick={onClose}>
              Schließen
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      {editing && (
        <TechniqueForm
          value={technique}
          onClose={() => setEditing(false)}
          onSave={(value) => changeTechnique(id, (t) => Object.assign(t, value))}
          onDelete={() => {
            changeTechnique(id, (t) => {
              t.deleted = true
            })
            onClose()
            toast(`„${technique.title}“ gelöscht`, {
              action: {
                label: 'Rückgängig',
                onClick: () => changeTechnique(id, (t) => void delete t.deleted),
              },
            })
          }}
        />
      )}
    </>
  )
}
