import { memo } from 'react'
import { useT } from '../../i18n/useT'
import type { KeyDef, KeyFace } from './keys'

interface Props {
  rows: KeyDef[][]
  second: boolean
  onKey: (face: KeyFace, key: KeyDef) => void
  /** Tasten sperren (z. B. Ziffern, die es in der Basis nicht gibt) */
  isDisabled?: (face: KeyFace) => boolean
}

export const Keypad = memo(function Keypad({ rows, second, onKey, isDisabled }: Props) {
  const t = useT()
  return (
    <div className="keypad" role="group" aria-label={t('calc.keys')}>
      {rows.flat().map((k, i) => {
        const face = second && k.second ? k.second : k
        const isSecond = k.action === 'second'
        return (
          <button
            key={i}
            type="button"
            className={`key key--${k.kind}${isSecond && second ? ' key--active' : ''}`}
            // Sichtbare Beschriftung zuerst, damit Sprachsteuerung «x²» findet; dann die Beschreibung
            aria-label={face.aria ? `${face.label}, ${t(face.aria)}` : undefined}
            aria-pressed={isSecond ? second : undefined}
            disabled={isDisabled?.(face)}
            onClick={() => onKey(face, k)}
          >
            {face.label}
          </button>
        )
      })}
    </div>
  )
})
