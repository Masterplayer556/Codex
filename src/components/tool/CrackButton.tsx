import { useT } from '../../i18n/useT'

interface Props {
  pending: boolean
  disabled?: boolean
  onStart: () => void
  onCancel: () => void
  /** Zwischenstand der Suche (z. B. bisher bester Text) */
  progress?: string | null
  /** Eingabe seit dem letzten Lauf geändert: Ergebnis gehört nicht mehr dazu */
  stale?: boolean
}

/** Start-Knopf für lange Suchen: während der Suche «Abbrechen» und Zwischenstand */
export function CrackButton({ pending, disabled, onStart, onCancel, progress, stale }: Props) {
  const t = useT()
  return (
    <div className="stack">
      {pending ? (
        <div className="btn-row">
          <button type="button" className="btn btn--primary" disabled>
            {t('crack.working')}
          </button>
          <button type="button" className="btn btn--secondary" onClick={onCancel}>
            {t('crack.cancel')}
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn--primary" disabled={disabled} onClick={onStart}>
          {t('crack.start')}
        </button>
      )}
      {pending && progress && (
        <p className="hint mono scanning" aria-live="polite">
          {t('crack.progress', { x: progress })}
        </p>
      )}
      {!pending && stale && <p className="hint">{t('crack.stale')}</p>}
    </div>
  )
}
