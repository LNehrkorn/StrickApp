import type { SVGProps } from 'react'

// Wollknäuel im Stil von lucide (gleiche Strichstärke).
export function YarnIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M5 9c5-1 10 0 14 3M4.5 14c6-2 11-1 15 2M9 3.5c2 4 3 10 2 17" />
    </svg>
  )
}
