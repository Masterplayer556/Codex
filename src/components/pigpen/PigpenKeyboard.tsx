import { Delete, Space, Trash2 } from 'lucide-react'
import { ALL_SYMBOLS } from '../../ciphers/pigpen'
import { useT } from '../../i18n/useT'
import { PigpenGlyph } from './PigpenGlyph'
import { symbolLabel } from './symbolLabel'

interface Props {
  onSymbol: (code: string) => void
  onSpace: () => void
  onBackspace: () => void
  onClear: () => void
}

const GROUPS = [ALL_SYMBOLS.slice(0, 9), ALL_SYMBOLS.slice(9, 18), ALL_SYMBOLS.slice(18, 22), ALL_SYMBOLS.slice(22, 26)]

/** Eigene Symbol-Tastatur: zwei Raster und zwei X, darunter Leerzeichen und Löschen. */
export function PigpenKeyboard({ onSymbol, onSpace, onBackspace, onClear }: Props) {
  const t = useT()
  return (
    <section className="pp-keyboard" aria-label={t('pigpen.keyboard')}>
      <div className="pp-keyboard__grids">
        {GROUPS.slice(0, 2).map((g, i) => (
          <div key={i} className="pp-keyboard__grid">
            {g.map((code) => (
              <button key={code} type="button" className="pp-key" aria-label={symbolLabel(code, t)} onClick={() => onSymbol(code)}>
                <PigpenGlyph code={code} size={26} />
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="pp-keyboard__x">
        {GROUPS.slice(2).map((g, i) => (
          <div key={i} className="pp-keyboard__xgroup">
            {g.map((code) => (
              <button key={code} type="button" className="pp-key" aria-label={symbolLabel(code, t)} onClick={() => onSymbol(code)}>
                <PigpenGlyph code={code} size={26} />
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="pp-keyboard__actions">
        <button type="button" className="pp-key pp-key--wide" aria-label={t('pigpen.space')} onClick={onSpace}>
          <Space size={20} aria-hidden="true" />
        </button>
        <button type="button" className="pp-key" aria-label={t('pigpen.backspace')} onClick={onBackspace}>
          <Delete size={20} aria-hidden="true" />
        </button>
        <button type="button" className="pp-key" aria-label={t('pigpen.clear')} onClick={onClear}>
          <Trash2 size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
