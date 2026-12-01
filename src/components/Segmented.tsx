import { useId } from 'react'

interface Option<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  hideLabel?: boolean
}

/** Segment-Umschalter als echte Radio-Gruppe (Tastatur und Screenreader). */
export function Segmented<T extends string>({ label, value, options, onChange, hideLabel }: Props<T>) {
  const id = useId()
  return (
    <div className="field">
      <span id={id} className={hideLabel ? 'sr-only' : 'label'}>
        {label}
      </span>
      <div className="segmented" role="radiogroup" aria-labelledby={id}>
        {options.map((o) => (
          <label key={o.value} className="segmented__opt">
            <input type="radio" name={id} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
