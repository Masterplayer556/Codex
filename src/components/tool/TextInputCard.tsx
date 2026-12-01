import { useId, useLayoutEffect, useRef } from 'react'

interface Props {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  /** Einzeilig (z. B. Schlüsselwort) */
  single?: boolean
}

/** Eingabe-Karte: Label im Label-Stil, Textfeld ohne Rahmen in Mono. Wächst mit dem Inhalt. */
export function TextInputCard({ label, value, onChange, placeholder, single }: Props) {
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
    placeholder,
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
        <input {...common} type="text" onChange={(e) => onChange(e.target.value)} />
      ) : (
        <textarea {...common} ref={ref} rows={2} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  )
}
