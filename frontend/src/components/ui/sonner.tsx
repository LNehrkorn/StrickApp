import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

// Aus shadcn/ui übernommen, ohne next-themes: die App hat nur ein helles Farbschema.
const Toaster = (props: ToasterProps) => (
  <Sonner
    className="toaster group"
    toastOptions={{
      classNames: {
        description: '!text-muted-foreground',
        actionButton: '!rounded-full !bg-primary !px-3 !font-bold !text-primary-foreground',
      },
    }}
    position="top-center"
    icons={{
      success: <CircleCheckIcon className="size-4" />,
      info: <InfoIcon className="size-4" />,
      warning: <TriangleAlertIcon className="size-4" />,
      error: <OctagonXIcon className="size-4" />,
      loading: <Loader2Icon className="size-4 animate-spin" />,
    }}
    style={
      {
        '--normal-bg': 'var(--card)',
        '--normal-text': 'var(--card-foreground)',
        '--normal-border': 'var(--border)',
        '--border-radius': 'var(--radius)',
        fontFamily: 'inherit',
      } as React.CSSProperties
    }
    {...props}
  />
)

export { Toaster }
