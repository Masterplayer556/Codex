import type { ReactNode } from 'react'
import { useT } from '../../i18n/useT'
import { useCopy } from '../../lib/useCopy'
import { openInWorkbench } from '../../workbench/useWorkbenchLink'

interface Props {
  label?: string
  /** Text zum Kopieren (und Anzeige, falls keine children) */
  text: string
  children?: ReactNode
  aside?: ReactNode
  /** «In Werkbank»: Verfahren und Einstellungen für den ersten Schritt */
  workbench?: { input: string; op: string; params?: Record<string, string> }
  /** Weitere Knöpfe (z. B. «Als Bild kopieren») */
  actions?: ReactNode
}

/** Ausgabe-Karte (dunkel) mit «Kopieren» und «In Werkbank». */
export function OutputCard({ label, text, children, aside, workbench, actions }: Props) {
  const t = useT()
  const [state, copy] = useCopy()
  return (
    <section className="output-card" aria-label={label ?? t('io.output')}>
      <div className="output-card__head">
        <p className="output-card__label">{label ?? t('io.output')}</p>
        {aside}
      </div>
      <div className="output-card__value" aria-live="polite">
        {children ?? (text ? text : <span className="output-card__empty">{t('io.empty')}</span>)}
      </div>
      <div className="output-card__actions">
        <button type="button" className="output-btn" onClick={() => copy(text)} disabled={!text}>
          {state === 'copied' ? t('io.copied') : state === 'failed' ? t('io.copyFailed') : t('io.copy')}
        </button>
        {workbench && (
          <button
            type="button"
            className="output-btn"
            disabled={!workbench.input.trim()}
            onClick={() => openInWorkbench(workbench.input, workbench.op, workbench.params)}
          >
            {t('io.toWorkbench')}
          </button>
        )}
        {actions}
      </div>
    </section>
  )
}
