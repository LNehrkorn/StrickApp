import { Smartphone } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EditDrawer, Field } from '@/components/edit-drawer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { setSyncCode, syncCode, syncNow } from '../sync'

export function SyncButton() {
  const [open, setOpen] = useState(false)
  const save = async (code: string) => {
    if (code !== syncCode()) setSyncCode(code)
    try {
      await syncNow()
      toast.success('Abgeglichen')
    } catch {
      toast.error('Abgleich hat nicht geklappt. Prüf den Code und das Internet.')
    }
  }
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Smartphone aria-hidden /> Geräte
      </Button>
      {open && (
        <EditDrawer
          title="Geräte verbinden"
          onClose={() => setOpen(false)}
          onSubmit={(data) => save(String(data.get('code')))}
        >
          <p className="text-sm text-muted-foreground">
            Gib auf jedem Gerät denselben Code ein, dann sind die Projekte überall gleich. Behalte den Code
            für dich, er ist auch dein Passwort.
          </p>
          <Field label="Sync-Code">
            <Input
              name="code"
              defaultValue={syncCode()}
              required
              pattern="[A-Za-z2-9]{5}(-[A-Za-z2-9]{5}){3}"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="font-semibold tracking-wider"
            />
          </Field>
        </EditDrawer>
      )}
    </>
  )
}
