// Fortschritt als Reihe gestrickter Maschen; rein dekorativ, die Zahlen stehen daneben als Text.
export function Stitches({ done, total, count = 16 }: { done: number; total: number; count?: number }) {
  const filled = total > 0 ? Math.round((done / total) * count) : 0
  return (
    <span className="flex gap-[3px] overflow-hidden">
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: feste Reihe ohne Umsortieren
        <svg key={i} viewBox="0 0 14 12" className="h-3 w-3.5 shrink-0" aria-hidden>
          <g
            fill={i < filled ? 'var(--primary)' : 'none'}
            stroke={i < filled ? 'var(--primary)' : 'var(--seam)'}
            strokeWidth="1.2"
          >
            <ellipse cx="4.2" cy="6" rx="2.2" ry="4.6" transform="rotate(-28 4.2 6)" />
            <ellipse cx="9.8" cy="6" rx="2.2" ry="4.6" transform="rotate(28 9.8 6)" />
          </g>
        </svg>
      ))}
    </span>
  )
}
