import { Check, Copy } from 'lucide-react'
import { useT } from '../i18n/useT'
import { useCopy } from '../lib/useCopy'

/** Zeile in einer Anzeige: Bezeichnung, Wert (mono), Kopier-Knopf */
export function CopyValue({ label, value, note }: { label: string; value: string; note?: string }) {
  const t = useT()
  const [state, copy] = useCopy()
  return (
    <div className="copy-row">
      <div className="copy-row__text">
        <span className="dtag">{label}</span>
        <span className="copy-row__value mono">{value}</span>
        {note && <span className="copy-row__note">{note}</span>}
      </div>
      <button type="button" className="icon-btn" aria-label={`${t('io.copy')}: ${label}`} onClick={() => copy(value)}>
        {state === 'copied' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}
