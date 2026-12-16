// Fortschritt als Reihe gestrickter Maschen; rein dekorativ, die Zahlen stehen daneben als Text.
export function Stitches({ done, total, count = 16 }: { done: number; total: number; count?: number }) {
  const filled = total > 0 ? Math.round((done / total) * count) : 0
  return (
    <span className="flex w-full max-w-72 gap-[3px]">
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: feste Reihe ohne Umsortieren
        <svg key={i} viewBox="0 0 14 12" className="aspect-[7/6] min-w-0 flex-1" aria-hidden>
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
