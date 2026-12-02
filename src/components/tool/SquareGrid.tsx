import { Fragment } from 'react'

interface Props {
  title: string
  /** Zeichen zeilenweise */
  chars: string
  cols: number
  /** Beschriftung der Zeilen und Spalten (z. B. 1–5 oder ADFGVX) */
  rowLabels?: string
  colLabels?: string
  /** Hervorgehobene Zeichen (aus dem Schlüssel) */
  highlight?: Set<string>
  /** Klein (für vier Quadrate nebeneinander) */
  small?: boolean
}

/** Schlüsselquadrat in einer Anzeige: Zeichen aus dem Schlüssel leuchten in Messing. */
export function SquareGrid({ title, chars, cols, rowLabels, colLabels, highlight, small }: Props) {
  const rows = Math.ceil(chars.length / cols)
  const labels = !!(rowLabels && colLabels)
  return (
    <figure className={`display pf-square${small ? ' pf-square--small' : ''}`} aria-label={`${title}: ${[...chars].join(' ')}`}>
      <figcaption className="dtag">{title}</figcaption>
      <div className="pf-square__grid" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${cols + (labels ? 1 : 0)}, var(--sq, 40px))` }}>
        {labels && <span className="is-label" />}
        {labels && [...colLabels!].map((c) => <span key={`c${c}`} className="is-label">{c}</span>)}
        {Array.from({ length: rows }, (_, r) => (
          <Fragment key={r}>
            {labels && <span className="is-label">{rowLabels![r]}</span>}
            {[...chars.slice(r * cols, r * cols + cols)].map((c, i) => (
              <span key={i} className={highlight?.has(c) ? 'is-key' : undefined}>
                {c}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
    </figure>
  )
}
