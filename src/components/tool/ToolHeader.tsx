import { ChevronDown, Info } from 'lucide-react'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'

/** Tools mit Erklärung (info.<id>.short / info.<id>.long) */
export type InfoId =
  | 'caesar'
  | 'vigenere'
  | 'pigpen'
  | 'a1z26'
  | 'atbash'
  | 'railfence'
  | 'playfair'
  | 'enigma'
  | 'affine'
  | 'bacon'
  | 'polybius'
  | 'columnar'
  | 'rot47'
  | 'bifid'
  | 'trifid'
  | 'adfgvx'
  | 'foursquare'
  | 'nihilist'
  | 'stego'
  | 'substitution'

export function ToolHeader({ eyebrow, title, info }: { eyebrow: string; title: string; info?: InfoId }) {
  return (
    <header className="tool-head">
      <p className="eyebrow eng">
        <span className="led" aria-hidden="true" />
        {eyebrow}
      </p>
      <h1 className="page-title">{title}</h1>
      <div className="rule" aria-hidden="true">
        <span className="rule__mark" />
      </div>
      {info && <ToolInfo id={info} />}
    </header>
  )
}

/** Kurze Erklärung immer sichtbar (ein Satz), Details zu Verfahren und Einstellungen aufklappbar. */
export function ToolInfo({ id }: { id: InfoId }) {
  const t = useT()
  const long = t(`info.${id}.long` as MessageKey)
  return (
    <details className="tool-info">
      <summary>
        <Info className="tool-info__icon" size={15} strokeWidth={2.2} aria-hidden="true" />
        <span className="tool-info__short">{t(`info.${id}.short` as MessageKey)}</span>
        <span className="tool-info__more">
          {t('info.more')}
          <ChevronDown size={14} strokeWidth={2.4} aria-hidden="true" />
        </span>
      </summary>
      <div className="tool-info__long">
        {long.split('\n\n').map((para, i) => {
          const lines = para.split('\n')
          const bullets = lines.filter((l) => l.startsWith('• '))
          if (!bullets.length) return <p key={i}>{para}</p>
          return (
            <div key={i}>
              {lines[0] && !lines[0].startsWith('• ') && <p>{lines[0]}</p>}
              <ul>
                {bullets.map((b) => (
                  <li key={b}>{b.slice(2)}</li>
                ))}
              </ul>
              {lines.slice(1).filter((l) => !l.startsWith('• ')).map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          )
        })}
      </div>
    </details>
  )
}
