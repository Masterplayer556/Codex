import { Minus, Plus } from 'lucide-react'
import { useId } from 'react'
import { useT } from '../../i18n/useT'

interface Props {
  label: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}

/** Regler mit −/+ Knöpfen und Wertanzeige. */
export function Stepper({ label, value, min, max, onChange }: Props) {
  const t = useT()
  const id = useId()
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)))
  return (
    <div className="field">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="stepper">
        <button type="button" className="stepper__btn" aria-label={t('opt.decrease')} onClick={() => set(value - 1)} disabled={value <= min}>
          <Minus size={18} aria-hidden="true" />
        </button>
        <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} />
        <button type="button" className="stepper__btn" aria-label={t('opt.increase')} onClick={() => set(value + 1)} disabled={value >= max}>
          <Plus size={18} aria-hidden="true" />
        </button>
        <output htmlFor={id} className="stepper__value mono">
          {value}
        </output>
      </div>
    </div>
  )
}
