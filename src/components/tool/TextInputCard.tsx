import { useId, useLayoutEffect, useRef } from 'react'
import { useT } from '../../i18n/useT'

interface Props {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  /** Beispielwert, erscheint als «z. B. …» (damit er nicht wie ein echter Wert aussieht) */
  example?: string
  /** Einzeilig (z. B. Schlüsselwort) */
  single?: boolean
  /** Tastatur auf dem Handy (nur einzeilig), z. B. 'numeric' */
  inputMode?: 'text' | 'numeric' | 'decimal'
}

/** Eingabe-Karte: Label im Label-Stil, Textfeld ohne Rahmen in Mono. Wächst mit dem Inhalt. */
export function TextInputCard({ label, value, onChange, placeholder, example, single, inputMode }: Props) {
  const t = useT()
  const id = useId()
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const common = {
    id,
    value,
    placeholder: placeholder ?? (example ? t('common.eg', { x: example }) : undefined),
    autoComplete: 'off',
    autoCorrect: 'off',
    autoCapitalize: 'off',
    spellCheck: false,
    className: 'input-card__field',
  }
  return (
    <div className="card input-card">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {single ? (
        <input {...common} type="text" inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <textarea {...common} ref={ref} rows={2} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  )
}
