import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'

type Props = {
  title: string
  onClose: () => void
  onSubmit: (data: FormData) => void
  onDelete?: () => void
  children: ReactNode
}

// Ein Formular im Bottom Sheet; die Felder kommen als children, gelesen wird per FormData.
export function EditDrawer({ title, onClose, onSubmit, onDelete, children }: Props) {
  return (
    // Safari rückt das fokussierte Feld selbst über die Tastatur; vauls eigenes Verschieben schob es aus dem Bild.
    <Drawer open repositionInputs={false} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="overscroll-contain">
        <form
          className="mx-auto flex w-full max-w-lg flex-col overflow-y-auto"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit(new FormData(e.currentTarget))
            onClose()
          }}
        >
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          <div className="grid gap-4 px-4">{children}</div>
          <DrawerFooter className="flex-row">
            {onDelete && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  onDelete()
                  onClose()
                }}
              >
                Löschen
              </Button>
            )}
            <Button type="submit" className="ml-auto min-w-32">
              Speichern
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: das Eingabefeld kommt als children
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}
