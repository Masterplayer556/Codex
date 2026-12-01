import { useState, type CSSProperties } from 'react'
import { useT } from '../../i18n/useT'
import { formatPercent } from '../../lib/format'
import { OutputCard } from './OutputCard'

export interface CandidateView {
  id: string
  title: string
  text: string
  probability: number
}

interface Props {
  candidates: CandidateView[]
  onApply: (id: string) => void
  /** Wie viele weitere Kandidaten sofort sichtbar sind */
  initial?: number
  /** «In Werkbank» für den besten Treffer */
  workbench?: { input: string; op: string; params?: Record<string, string> }
}

/** Bester Treffer als Ausgabe-Karte, darunter weitere Möglichkeiten zum Antippen. */
export function CandidateList({ candidates, onApply, initial = 4, workbench }: Props) {
  const t = useT()
  const [all, setAll] = useState(false)
  if (candidates.length === 0) return null
  const [best, ...rest] = candidates
  const shown = all ? rest : rest.slice(0, initial)

  return (
    <>
      <OutputCard
        label={`${t('crack.best')} · ${best.title}`}
        text={best.text}
        aside={<span className="output-card__pct">{formatPercent(best.probability)}</span>}
        workbench={workbench}
      />
      {rest.length > 0 && (
        <section className="candidates" aria-labelledby="cand-head">
          <div className="section-head">
            <h2 id="cand-head" className="label">
              {t('crack.others')}
            </h2>
          </div>
          <ul className="candidates__list">
            {shown.map((c) => (
              <li key={c.id}>
                <button type="button" className="candidate" onClick={() => onApply(c.id)}>
                  <span className="candidate__top">
                    <span className="candidate__title">{c.title}</span>
                    <span className="candidate__pct">{formatPercent(c.probability)}</span>
                  </span>
                  <span className="candidate__text mono">{c.text}</span>
                  <span className="candidate__meter" aria-hidden="true" style={{ '--p': c.probability } as CSSProperties} />
                </button>
              </li>
            ))}
          </ul>
          {!all && rest.length > initial && (
            <button type="button" className="btn btn--secondary" onClick={() => setAll(true)}>
              {t('crack.showAll', { n: rest.length })}
            </button>
          )}
          <p className="hint">{t('crack.applyHint')}</p>
        </section>
      )}
      <p className="hint">{t('crack.explain')}</p>
    </>
  )
}
