import { Delete, Keyboard } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { ExactResult } from '../../calc/exact'
import { CONTINUES_WITH_ANS, SCIENTIFIC_KEYS, deleteBefore, type KeyDef, type KeyFace } from '../../components/calc/keys'
import { CalcModeSelect } from '../../components/calc/CalcModeSelect'
import { Keypad } from '../../components/calc/Keypad'
import { useCalcStore } from '../../components/calc/useCalcHistory'
import { Segmented } from '../../components/Segmented'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useT } from '../../i18n/useT'
import { saveEntry, useHistoryEnabled } from '../../history/useHistory'
import { useSettings } from '../../settings/useSettings'
import { compute } from '../../workers/client'
import type { CalcSummary } from '../../workers/ops'
import { useCompute } from '../../workers/useCompute'

const fmtTime = (ts: number) =>
  new Date(ts).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Schriftgrösse des Ergebnisses je nach Länge, damit nichts überläuft */
const resultSize = (s: string) => (s.length <= 11 ? 40 : s.length <= 15 ? 32 : s.length <= 20 ? 26 : 20)

export default function ScientificPage() {
  const t = useT()
  const q = useToolQuery()
  const { settings, update } = useSettings()
  const store = useCalcStore()
  const historyOn = useHistoryEnabled()
  const [expr, setExpr] = useState(q.get('input') ?? '')
  const [committed, setCommitted] = useState(false)
  const [second, setSecond] = useState(false)
  const [deviceKbd, setDeviceKbd] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const caret = useRef<number | null>(null)

  const angle = settings.angle
  const text = useDeferredValue(expr)
  // Rechnen im Web Worker: math.js belastet so nie den Hauptthread
  const computed = useCompute('calc', text.trim() ? [text, { angle, ans: store.ans }] : null, 0)
  const result: CalcSummary = useMemo(
    () => (text.trim() && computed.result ? computed.result : { ok: false, error: 'empty' }),
    [text, computed.result],
  )

  // Exakte Form (nerdamer wird erst jetzt geladen)
  const [exact, setExact] = useState<{ key: string; value: ExactResult | null } | null>(null)
  const exactKey = `${text}|${angle}|${store.ansExact}`
  useEffect(() => {
    if (!store.exact || !result.ok) return
    let alive = true
    void compute('exact', text, { angle, ansExact: store.ansExact, numeric: result.numeric }).then((value) => {
      if (alive) setExact({ key: exactKey, value })
    })
    return () => {
      alive = false
    }
  }, [store.exact, result, text, angle, store.ansExact, exactKey])
  const exactNow = store.exact && result.ok && exact?.key === exactKey ? exact.value : null
  const exactPending = store.exact && result.ok && exact?.key !== exactKey

  const setCaret = (pos: number) => {
    caret.current = pos
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (el && document.activeElement === el) el.setSelectionRange(pos, pos)
    })
  }

  const insert = useCallback(
    (s: string) => {
      if (committed) {
        const next = CONTINUES_WITH_ANS.has(s) ? 'Ans' + s : s
        setExpr(next)
        setCommitted(false)
        setCaret(next.length)
        return
      }
      const el = inputRef.current
      const start = el && document.activeElement === el ? (el.selectionStart ?? expr.length) : (caret.current ?? expr.length)
      const end = el && document.activeElement === el ? (el.selectionEnd ?? start) : start
      const next = expr.slice(0, start) + s + expr.slice(end)
      setExpr(next)
      setCaret(start + s.length)
    },
    [committed, expr],
  )

  const equals = useCallback(() => {
    if (!result.ok) return
    store.add(
      { expr, result: result.display, exact: exactNow?.display, time: Date.now() },
      result.numeric,
      exactNow?.raw ?? null,
    )
    if (historyOn) {
      void saveEntry({ tool: 'scientific', mode: 'scientific', input: expr, output: exactNow?.display ?? result.display, params: { input: expr } })
    }
    setCommitted(true)
  }, [expr, result, exactNow, store, historyOn])

  const onKey = useCallback(
    (face: KeyFace, key: KeyDef) => {
      if (face.action === 'second') return setSecond((s) => !s)
      if (face.action === 'clear') {
        setExpr('')
        setCommitted(false)
        caret.current = 0
        return
      }
      if (face.action === 'equals') return equals()
      if (face.insert) insert(face.insert)
      if (second && key.second) setSecond(false)
    },
    [equals, insert, second],
  )

  const backspace = () => {
    if (committed) {
      setCommitted(false)
      return
    }
    const pos = caret.current ?? expr.length
    const r = deleteBefore(expr, pos)
    setExpr(r.text)
    setCaret(r.caret)
  }

  const errorText = !result.ok
    ? result.error === 'empty'
      ? ''
      : result.error === 'syntax'
        ? t('calc.err.syntax')
        : result.error === 'unknown'
          ? t('calc.err.unknown', { x: result.detail ?? '' })
          : result.error === 'undefined'
            ? t('calc.err.undefined')
            : result.error === 'divzero'
              ? t('calc.err.divzero')
              : result.error === 'overflow'
                ? t('calc.err.overflow')
                : t('calc.err.other', { x: result.detail ?? '' })
    : ''

  const main = result.ok ? (exactNow ? exactNow.display : result.display) : ''

  return (
    <div className="page calc">
      <CalcModeSelect value="scientific" />

      <div className="card calc-display">
        <div className="calc-display__row">
          <label htmlFor="calc-expr" className="sr-only">
            {t('calc.expression')}
          </label>
          <input
            id="calc-expr"
            ref={inputRef}
            className="calc-display__expr mono"
            value={committed ? `${expr} =` : expr}
            inputMode={deviceKbd ? 'text' : 'none'}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            onChange={(e) => {
              setExpr(committed ? e.target.value.replace(/ =$/, '') : e.target.value)
              setCommitted(false)
              caret.current = e.target.selectionStart
            }}
            onSelect={(e) => (caret.current = e.currentTarget.selectionStart)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                equals()
              }
            }}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label={deviceKbd ? t('calc.keypad') : t('calc.keyboard')}
            aria-pressed={deviceKbd}
            onClick={() => {
              setDeviceKbd((d) => !d)
              requestAnimationFrame(() => inputRef.current?.focus())
            }}
          >
            <Keyboard size={20} aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn" aria-label={t('calc.backspace')} onClick={backspace}>
            <Delete size={20} aria-hidden="true" />
          </button>
        </div>
        <output
          htmlFor="calc-expr"
          className={`calc-display__result mono${committed ? ' calc-display__result--final' : ''}`}
          style={{ fontSize: resultSize(main) }}
          aria-live="polite"
        >
          {main || ' '}
        </output>
        <p className="calc-display__note">
          {errorText ||
            (store.exact && result.ok
              ? exactNow
                ? exactNow.display !== result.display
                  ? `≈ ${result.display}`
                  : ' '
                : exactPending
                  ? ' '
                  : t('calc.noExact')
              : ' ')}
        </p>
      </div>

      <div className="calc-options">
        <label className="check-row">
          <input type="checkbox" checked={store.exact} onChange={(e) => store.save({ exact: e.target.checked })} />
          <span>{t('calc.exact')}</span>
        </label>
        <div className="calc-options__angle">
          <Segmented
            label={t('calc.angle')}
            hideLabel
            value={angle}
            onChange={(a) => update({ angle: a })}
            options={[
              { value: 'deg', label: 'DEG' },
              { value: 'rad', label: 'RAD' },
            ]}
          />
        </div>
      </div>

      <Keypad rows={SCIENTIFIC_KEYS} second={second} onKey={onKey} />

      <section className="calc-history" aria-labelledby="calc-hist">
        <div className="section-head">
          <h2 id="calc-hist" className="label">
            {t('calc.history')}
          </h2>
          {store.history.length > 0 && (
            <button type="button" className="link-btn" onClick={() => store.save({ history: [] })}>
              {t('calc.clearHistory')}
            </button>
          )}
        </div>
        {store.history.length === 0 ? (
          <p className="empty">{t('calc.historyEmpty')}</p>
        ) : (
          <ul className="history-list">
            {store.history.map((h) => (
              <li key={h.time}>
                <button
                  type="button"
                  className="history-item"
                  aria-label={`${t('calc.reuse')}: ${h.expr} = ${h.exact ?? h.result}`}
                  onClick={() => {
                    setExpr(h.expr)
                    setCommitted(false)
                    setCaret(h.expr.length)
                  }}
                >
                  <span className="history-item__main mono">
                    {h.expr} = {h.exact ?? h.result}
                  </span>
                  <span className="history-item__meta">{fmtTime(h.time)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
