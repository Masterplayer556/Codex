import { ClipboardPaste, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useT } from '../../i18n/useT'
import { registerMainInput } from './ioBus'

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
  const [pasteFailed, setPasteFailed] = useState(false)
  // Mehrzeilige Eingabe = Haupt-Eingabe der Seite (Ziel für «Als Eingabe»)
  const changeRef = useRef(onChange)
  useEffect(() => {
    changeRef.current = onChange
  })
  useEffect(() => (single ? undefined : registerMainInput((v) => changeRef.current(v))), [single])
  const canPaste = !single && typeof navigator !== 'undefined' && typeof navigator.clipboard?.readText === 'function'
  const paste = async () => {
    try {
      const v = await navigator.clipboard.readText()
      setPasteFailed(false)
      if (v) onChange(v)
    } catch {
      setPasteFailed(true)
    }
  }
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
      <div className="input-card__head">
        <label htmlFor={id} className="label">
          {label}
        </label>
        {!single && (
          <div className="input-card__tools">
            {canPaste && (
              <button type="button" className="icon-btn icon-btn--small" aria-label={t('io.paste')} title={t('io.paste')} onClick={() => void paste()}>
                <ClipboardPaste size={17} aria-hidden="true" />
              </button>
            )}
            {value && (
              <button
                type="button"
                className="icon-btn icon-btn--small"
                aria-label={t('io.clear')}
                title={t('io.clear')}
                onClick={() => {
                  onChange('')
                  ref.current?.focus()
                }}
              >
                <X size={17} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
      {single ? (
        <input {...common} type="text" inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <textarea {...common} ref={ref} rows={2} onChange={(e) => onChange(e.target.value)} />
      )}
      {pasteFailed && <p className="hint">{t('io.pasteFailed')}</p>}
    </div>
  )
}
