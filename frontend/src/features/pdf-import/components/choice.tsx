import { useId } from 'react'

// Eine Auswahl als Pillen (Radio-Buttons), z. B. für Größen.
export function Choice({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: string[]
  value?: string
  onChange: (value: string) => void
}) {
  const name = useId()
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-bold tracking-wide text-muted-foreground uppercase">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="inline-flex min-h-11 min-w-14 cursor-pointer items-center justify-center rounded-full border border-input bg-card px-4 font-bold tabular-nums transition-colors has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
