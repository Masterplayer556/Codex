import { Delete } from 'lucide-react'
import { useCallback, useDeferredValue, useMemo, useState } from 'react'
import { evaluateProg, formatProg, literal, ProgError, type PBase, type Width } from '../../calc/programmer'
import { CalcModeSelect } from '../../components/calc/CalcModeSelect'
import { PROGRAMMER_KEYS, type KeyFace } from '../../components/calc/keys'
import { Keypad } from '../../components/calc/Keypad'
import { Segmented } from '../../components/Segmented'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { saveEntry, useHistoryEnabled } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

const BASES: { base: PBase; short: string }[] = [
  { base: 16, short: 'HEX' },
  { base: 10, short: 'DEC' },
  { base: 8, short: 'OCT' },
  { base: 2, short: 'BIN' },
]
const VALID: Record<PBase, RegExp> = { 2: /^[01]$/, 8: /^[0-7]$/, 10: /^[0-9]$/, 16: /^[0-9A-F]$/ }

export default function ProgrammerPage() {
  const t = useT()
  const q = useToolQuery()
  const historyOn = useHistoryEnabled()
  const [expr, setExpr] = useState(q.get('input') ?? '')
  const [base, setBase] = useState<PBase>(([2, 8, 10, 16] as number[]).includes(Number(q.get('base'))) ? (Number(q.get('base')) as PBase) : 10)
  const [width, setWidth] = useState<Width>(([8, 16, 32, 64] as number[]).includes(Number(q.get('width'))) ? (Number(q.get('width')) as Width) : 32)
  const [signed, setSigned] = useState(q.get('signed') !== '0')
  const text = useDeferredValue(expr)

  const result = useMemo(() => {
    if (!text.trim()) return { value: 0n, error: null as string | null, empty: true }
    try {
      return { value: evaluateProg(text, { width, base, signed }), error: null, empty: false }
    } catch (e) {
      const m = e instanceof ProgError ? e.message : 'syntax'
      const [kind, x] = m.split(':')
      return {
        value: null,
        error: kind === 'digit' ? t('prog.err.digit', { x: x ?? '' }) : kind === 'div0' ? t('prog.err.div0') : t('prog.err.syntax'),
        empty: false,
      }
    }
  }, [text, width, base, signed, t])

  const value = result.value
  const opts = { width, signed }

  const switchBase = (b: PBase) => {
    // Aktuellen Wert in die neue Basis übernehmen
    if (value !== null && !result.empty) setExpr(literal(value, b))
    else if (result.error) setExpr('')
    setBase(b)
  }

  const onKey = useCallback(
    (face: KeyFace) => {
      if (face.action === 'clear') return setExpr('')
      if (face.action === 'backspace') return setExpr((e) => e.replace(/\s*(AND|OR|XOR|NOT|<<|>>|%)\s*$|.$/i, ''))
      if (face.action === 'equals') {
        if (value === null || result.empty) return
        if (historyOn) {
          void saveEntry({
            tool: 'programmer',
            mode: `${width}${signed ? 's' : 'u'}`,
            input: expr,
            output: `${formatProg(value, 10, { width, signed })} = 0x${formatProg(value, 16, { width, signed }).replace(/ /g, '')}`,
            params: { input: expr, base: String(base), width: String(width), signed: signed ? '1' : '0' },
          })
        }
        setExpr(literal(value, base))
        return
      }
      if (face.insert) setExpr((e) => e + face.insert)
    },
    [value, result.empty, historyOn, expr, base, width, signed],
  )

  const isDisabled = useCallback((face: KeyFace) => !!face.insert && /^[0-9A-F]$/.test(face.insert) && !VALID[base].test(face.insert), [base])

  const toggleBit = (i: number) => {
    const v = (value ?? 0n) ^ (1n << BigInt(i))
    setExpr(literal(v, base))
  }

  const bits = value ?? 0n
  const rows = Array.from({ length: width / 8 }, (_, r) => width - 8 * r - 1)

  return (
    <div className="page calc">
      <CalcModeSelect value="programmer" />

      <div className="card calc-display">
        <div className="calc-display__row">
          <label htmlFor="prog-expr" className="sr-only">
            {t('calc.expression')}
          </label>
          <input
            id="prog-expr"
            className="calc-display__expr mono"
            value={expr}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            onChange={(e) => setExpr(e.target.value)}
          />
          <button type="button" className="icon-btn" aria-label={t('calc.backspace')} onClick={() => onKey({ label: '⌫', action: 'backspace' })}>
            <Delete size={20} aria-hidden="true" />
          </button>
        </div>
        <ul className="prog-results" aria-live="polite">
          {BASES.map((b) => (
            <li key={b.base}>
              <button
                type="button"
                className={`prog-row${base === b.base ? ' prog-row--active' : ''}`}
                aria-pressed={base === b.base}
                aria-label={t('prog.useBase', { b: b.short })}
                onClick={() => switchBase(b.base)}
              >
                <span className="prog-row__base">{b.short}</span>
                <span className="prog-row__value mono">{value !== null ? formatProg(value, b.base, opts) : '—'}</span>
              </button>
            </li>
          ))}
        </ul>
        {result.error && <p className="calc-display__note hint--error">{result.error}</p>}
      </div>

      <div className="calc-options">
        <label className="check-row">
          <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} />
          <span>{t('prog.signed')}</span>
        </label>
        <div className="calc-options__width">
          <Segmented
            label={t('prog.width')}
            hideLabel
            value={String(width)}
            onChange={(w) => setWidth(Number(w) as Width)}
            options={['8', '16', '32', '64'].map((w) => ({ value: w, label: w }))}
          />
        </div>
      </div>

      <Keypad rows={PROGRAMMER_KEYS} second={false} onKey={onKey} isDisabled={isDisabled} />

      <details className="card details">
        <summary>{t('prog.bits')}</summary>
        <div className="bit-grid" role="group" aria-label={t('prog.bits')}>
          {rows.map((top) => (
            <div key={top} className="bit-row">
              <span className="bit-row__index mono">{top}</span>
              {Array.from({ length: 8 }, (_, k) => top - k).map((i) => {
                const on = ((bits >> BigInt(i)) & 1n) === 1n
                return (
                  <button
                    key={i}
                    type="button"
                    className={`bit${on ? ' bit--on' : ''}`}
                    aria-label={t('prog.bit', { n: i })}
                    aria-pressed={on}
                    onClick={() => toggleBit(i)}
                  >
                    {on ? 1 : 0}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </details>
      <p className="hint">{t('prog.hint')}</p>
    </div>
  )
}
