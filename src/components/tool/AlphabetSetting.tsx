import { useId, useState } from 'react'
import { validateAlphabet } from '../../ciphers/alphabet'
import { useT } from '../../i18n/useT'

interface Props {
  /** Aktuell gültiges eigenes Alphabet oder '' */
  value: string
  onChange: (v: string) => void
  defaultLabel: string
}

/** «Alphabet A–Z» mit Knopf «Eigenes …» und Eingabefeld mit Prüfung. */
export function AlphabetSetting({ value, onChange, defaultLabel }: Props) {
  const t = useT()
  const id = useId()
  const [open, setOpen] = useState(!!value)
  const [draft, setDraft] = useState(value)
  const error = draft ? validateAlphabet(draft) : null

  return (
    <div className="field">
      <div className="alphabet-row">
        <span className="label">
          {t('opt.alphabet')} {value ? '' : defaultLabel}
        </span>
        <button
          type="button"
          className="chip chip--accent"
          aria-expanded={open}
          onClick={() => {
            if (open) {
              setDraft('')
              onChange('')
            }
            setOpen(!open)
          }}
        >
          {open ? t('opt.alphabet.reset') : t('opt.alphabet.custom')}
        </button>
      </div>
      {open && (
        <div className="card input-card">
          <label htmlFor={id} className="label">
            {t('opt.alphabet.field')}
          </label>
          <input
            id={id}
            className="input-card__field"
            value={draft}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
            aria-invalid={!!error}
            aria-describedby={`${id}-hint`}
            onChange={(e) => {
              const v = e.target.value
              setDraft(v)
              onChange(v && !validateAlphabet(v) ? v : '')
            }}
          />
          <p id={`${id}-hint`} className={error ? 'hint hint--error' : 'hint'}>
            {error === 'duplicate' ? t('opt.alphabet.duplicate') : error === 'tooShort' ? t('opt.alphabet.tooShort') : t('opt.alphabet.hint')}
          </p>
        </div>
      )}
    </div>
  )
}
