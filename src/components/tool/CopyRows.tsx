import { useT } from '../../i18n/useT'
import { useCopy } from '../../lib/useCopy'

function CopyRow({ label, value }: { label: string; value: string }) {
  const t = useT()
  const [state, copy] = useCopy()
  return (
    <li className="color-row">
      <span className="color-row__label">{label}</span>
      <span className="color-row__value mono">{value}</span>
      <button type="button" className="output-btn" onClick={() => copy(value)}>
        {state === 'copied' ? t('io.copied') : t('io.copy')}
      </button>
    </li>
  )
}

/** Liste «Name · Wert · Kopieren» (alle Formate auf einen Blick) */
export function CopyRows({ title, rows }: { title: string; rows: { label: string; value: string }[] }) {
  return (
    <section className="card" aria-label={title}>
      <h2 className="label">{title}</h2>
      <ul className="color-rows">
        {rows.map((r) => (
          <CopyRow key={r.label} label={r.label} value={r.value} />
        ))}
      </ul>
    </section>
  )
}
