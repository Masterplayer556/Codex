import { useState } from 'react'

interface Props {
  id: string
  value: number
  min: number
  max: number
  step?: number
  onCommit: (v: number) => void
}

/**
 * Zahlenfeld, in das man frei tippen kann: begrenzt wird erst beim Verlassen (oder Enter).
 * Sonst würde «8» beim Tippen von «800» sofort auf das Minimum springen.
 */
export function NumberField({ id, value, min, max, step = 1, onCommit }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    const n = Number(draft.replace(',', '.'))
    if (draft.trim() && Number.isFinite(n)) onCommit(Math.min(max, Math.max(min, Math.round(n / step) * step)))
    setDraft(null)
  }
  return (
    <input
      id={id}
      className="num-input mono"
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={step}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  )
}
