import { useDeferredValue, useState, type ReactNode } from 'react'
import type { MatrixOp } from '../../calc/advanced'
import type { AdvRequest, AdvResult } from '../../calc/advancedOps'
import { formatNumber, groupThousands, superscript } from '../../calc/format'
import { CalcModeSelect } from '../../components/calc/CalcModeSelect'
import { OutputCard } from '../../components/tool/OutputCard'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'
import { useSettings } from '../../settings/useSettings'
import { useCompute } from '../../workers/useCompute'

type Section = 'solve' | 'calculus' | 'matrix' | 'complex' | 'stats' | 'primes' | 'units'
const SECTIONS: Section[] = ['solve', 'calculus', 'matrix', 'complex', 'stats', 'primes', 'units']

/** Berechnung im Worker; liefert das Ergebnis der passenden Art (oder null, solange es rechnet) */
function useAdvanced<K extends AdvResult['kind']>(req: (AdvRequest & { kind: K }) | null): Extract<AdvResult, { kind: K }> | null {
  const { latest: result } = useCompute('advanced', req ? [req] : null, 150)
  return result && req && result.kind === req.kind ? (result as Extract<AdvResult, { kind: K }>) : null
}

function Field({ id, label, value, onChange, multiline }: { id: string; label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) {
  const common = { id, value, autoCapitalize: 'off', autoCorrect: 'off', spellCheck: false, className: 'input-card__field' }
  return (
    <div className="card input-card">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {multiline ? <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} /> : <input {...common} onChange={(e) => onChange(e.target.value)} />}
    </div>
  )
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="adv-rows">
      {rows.map(([k, v]) => (
        <div key={k} className="adv-row">
          <dt>{k}</dt>
          <dd className="mono">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const fmt = (n: number) => (Number.isFinite(n) ? formatNumber(n) : '—')

function MatrixView({ m }: { m: number[][] }) {
  return (
    <table className="matrix mono">
      <tbody>
        {m.map((r, i) => (
          <tr key={i}>
            {r.map((x, j) => (
              <td key={j}>{fmt(x)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function AdvancedPage() {
  const t = useT()
  const q = useToolQuery()
  const [section, setSection] = useState<Section>(SECTIONS.includes(q.get('section') as Section) ? (q.get('section') as Section) : 'solve')

  return (
    <div className="page calc">
      <CalcModeSelect value="advanced" />
      <div className="field">
        <label htmlFor="adv-section" className="label">
          {t('adv.section')}
        </label>
        <select id="adv-section" className="select" value={section} onChange={(e) => setSection(e.target.value as Section)}>
          {SECTIONS.map((s) => (
            <option key={s} value={s}>
              {t(`adv.${s}` as MessageKey)}
            </option>
          ))}
        </select>
      </div>
      {section === 'solve' && <SolvePanel initial={q.get('input') ?? 'x^2-5x+6=0'} />}
      {section === 'calculus' && <CalculusPanel initial={q.get('input') ?? 'x^2*sin(x)'} />}
      {section === 'matrix' && <MatrixPanel />}
      {section === 'complex' && <ComplexPanel initial={q.get('input') ?? '(3+4i)*(1-2i)'} />}
      {section === 'stats' && <StatsPanel initial={q.get('input') ?? '2 4 4 4 5 5 7 9'} />}
      {section === 'primes' && <PrimesPanel initial={q.get('input') ?? '360 84'} />}
      {section === 'units' && <UnitsPanel initial={q.get('input') ?? '5 km/h to m/s'} />}
    </div>
  )
}

function SolvePanel({ initial }: { initial: string }) {
  const t = useT()
  const [input, setInput] = useState(initial)
  const text = useDeferredValue(input)
  const r = useAdvanced(text.trim() ? { kind: 'solve', text } : null)
  const out = r?.solution ? r.solution.vars.map((v) => `${v.name} = ${v.values.join(', ')}`).join('\n') : ''
  useHistoryRecorder({ tool: 'advanced', mode: 'solve', input: text, output: out, params: { section: 'solve', input: text } })
  return (
    <>
      <Field id="adv-eq" label={t('adv.equations')} value={input} onChange={setInput} multiline />
      <p className="hint">{t('adv.solveHint')}</p>
      <OutputCard label={t('adv.solutions')} text={out}>
        {r && !r.solution ? <span className="output-card__empty">{t('adv.noSolution')}</span> : undefined}
      </OutputCard>
    </>
  )
}

function CalculusPanel({ initial }: { initial: string }) {
  const t = useT()
  const [f, setF] = useState(initial)
  const [a, setA] = useState('0')
  const [b, setB] = useState('π')
  const fx = useDeferredValue(f)
  const r = useAdvanced({ kind: 'calculus', f: fx, a, b })?.result
  useHistoryRecorder({ tool: 'advanced', mode: 'calculus', input: fx, output: r?.deriv ?? '', params: { section: 'calculus', input: fx } })
  return (
    <>
      <Field id="adv-f" label={t('adv.function')} value={f} onChange={setF} />
      <div className="card">
        <Rows
          rows={[
            [t('adv.derivative'), r ? (r.deriv ?? '—') : '…'],
            [t('adv.antiderivative'), r ? (r.F ? `${r.F} + C` : t('adv.noClosed')) : '…'],
          ]}
        />
      </div>
      <div className="units-row adv-bounds">
        <Field id="adv-a" label={t('adv.from')} value={a} onChange={setA} />
        <span aria-hidden="true">∫</span>
        <Field id="adv-b" label={t('adv.to')} value={b} onChange={setB} />
      </div>
      <OutputCard
        label={t('adv.definite')}
        text={r?.numeric != null ? (r.exact ? `${r.exact} ≈ ${fmt(r.numeric)}` : fmt(r.numeric)) : ''}
        aside={<span className="output-card__label">{t('adv.numeric')}</span>}
      />
    </>
  )
}

function MatrixPanel() {
  const t = useT()
  const [a, setA] = useState('1 2; 3 4')
  const [b, setB] = useState('5 6; 7 8')
  const [op, setOp] = useState<MatrixOp>('det')
  const needsB = op === 'add' || op === 'sub' || op === 'mul'
  const r = useAdvanced({ kind: 'matrix', a, b, op })
  const value = r?.value ?? null
  // Kopiertext lesbar formatiert (Zeilen mit «;»), komplexe Eigenwerte kommen schon als Text
  const cell = (v: number | string) => (typeof v === 'string' ? v : fmt(v))
  const text =
    value === null
      ? ''
      : typeof value === 'number'
        ? fmt(value)
        : Array.isArray(value[0])
          ? (value as number[][]).map((row) => row.map(cell).join(' ')).join('; ')
          : (value as (number | string)[]).map(cell).join(', ')
  const err: MessageKey | null = r?.error ? (`adv.err.${r.error}` as MessageKey) : null
  return (
    <>
      <Field id="adv-ma" label={t('adv.matrixA')} value={a} onChange={setA} multiline />
      {needsB && <Field id="adv-mb" label={t('adv.matrixB')} value={b} onChange={setB} multiline />}
      <p className="hint">{t('adv.matrixHint')}</p>
      <div className="field">
        <label htmlFor="adv-op" className="label">
          {t('adv.op')}
        </label>
        <select id="adv-op" className="select" value={op} onChange={(e) => setOp(e.target.value as MatrixOp)}>
          {(['det', 'inv', 'transpose', 'add', 'sub', 'mul', 'eigs'] as MatrixOp[]).map((o) => (
            <option key={o} value={o}>
              {t(`adv.op.${o}` as MessageKey)}
            </option>
          ))}
        </select>
      </div>
      {err && <p className="hint hint--error">{t(err)}</p>}
      <OutputCard text={text}>
        {value === null
          ? undefined
          : typeof value === 'number'
            ? fmt(value)
            : Array.isArray(value[0])
              ? <MatrixView m={value as number[][]} />
              : (value as (number | string)[]).map(cell).join(', ')}
      </OutputCard>
    </>
  )
}

function ComplexPanel({ initial }: { initial: string }) {
  const t = useT()
  const { settings } = useSettings()
  const [input, setInput] = useState(initial)
  const text = useDeferredValue(input)
  const r = useAdvanced({ kind: 'complex', input: text, angle: settings.angle })
  return (
    <>
      <Field id="adv-c" label={t('adv.complexInput')} value={input} onChange={setInput} />
      <p className="hint">{t('adv.complexHint')}</p>
      <div className="card">
        <Rows
          rows={[
            [t('adv.cartesian'), r ? (r.cart ?? '—') : '…'],
            [t('adv.polar'), r ? (r.polar ?? '—') : '…'],
          ]}
        />
      </div>
    </>
  )
}

function StatsPanel({ initial }: { initial: string }) {
  const t = useT()
  const [input, setInput] = useState(initial)
  const text = useDeferredValue(input)
  const r = useAdvanced({ kind: 'stats', text })
  const s = r?.stats ?? null
  useHistoryRecorder({ tool: 'advanced', mode: 'stats', input: text, output: s ? `x̄ = ${fmt(s.mean)}, s = ${fmt(s.sdSample)}` : '', params: { section: 'stats', input: text } })
  return (
    <>
      <Field id="adv-s" label={t('adv.numbers')} value={input} onChange={setInput} multiline />
      <p className="hint">{t('adv.numbersHint')}</p>
      {s ? (
        <div className="card">
          <Rows
            rows={[
              [t('adv.st.n'), String(s.n)],
              [t('adv.st.sum'), fmt(s.sum)],
              [t('adv.st.mean'), fmt(s.mean)],
              [t('adv.st.median'), fmt(s.median)],
              [t('adv.st.modes'), s.modes.length ? s.modes.map(fmt).join(', ') : t('adv.none')],
              [t('adv.st.min'), fmt(s.min)],
              [t('adv.st.max'), fmt(s.max)],
              [t('adv.st.range'), fmt(s.range)],
              [t('adv.st.q1'), fmt(s.q1)],
              [t('adv.st.q3'), fmt(s.q3)],
              [t('adv.st.sdSample'), fmt(s.sdSample)],
              [t('adv.st.sdPop'), fmt(s.sdPop)],
              [t('adv.st.varSample'), fmt(s.varSample)],
              [t('adv.st.varPop'), fmt(s.varPop)],
            ]}
          />
        </div>
      ) : (
        r && text.trim() && <p className="hint hint--error">{t('adv.err')}</p>
      )}
    </>
  )
}

function PrimesPanel({ initial }: { initial: string }) {
  const t = useT()
  const [input, setInput] = useState(initial)
  const text = useDeferredValue(input)
  const r = useAdvanced({ kind: 'primes', text })
  const rows: [string, string][] = r
    ? [
        ...r.rows.map((x): [string, string] => [
          groupThousands(x.n),
          x.prime ? t('adv.prime') : x.factors.map(([p, e]) => groupThousands(p) + (e > 1 ? superscript(String(e)) : '')).join(' · '),
        ]),
        ...(r.gcd !== null ? ([[t('adv.gcd'), groupThousands(r.gcd)]] as [string, string][]) : []),
        ...(r.lcm !== null ? ([[t('adv.lcm'), groupThousands(r.lcm)]] as [string, string][]) : []),
      ]
    : []
  useHistoryRecorder({ tool: 'advanced', mode: 'primes', input: text, output: rows.map((x) => x.join(' = ')).join('; '), params: { section: 'primes', input: text } })
  return (
    <>
      <Field id="adv-p" label={t('adv.integers')} value={input} onChange={setInput} />
      <p className="hint">{t('adv.primesHint')}</p>
      {r?.error && <p className="hint hint--error">{t(r.error === 'tooLarge' ? 'adv.err.tooLarge' : 'adv.err')}</p>}
      {rows.length > 0 && (
        <div className="card">
          <Rows rows={rows} />
        </div>
      )}
    </>
  )
}

function UnitsPanel({ initial }: { initial: string }) {
  const t = useT()
  const [input, setInput] = useState(initial)
  const text = useDeferredValue(input)
  const r = useAdvanced({ kind: 'units', text })
  useHistoryRecorder({ tool: 'advanced', mode: 'units', input: text, output: r?.value ?? '', params: { section: 'units', input: text } })
  return (
    <>
      <Field id="adv-u" label={t('adv.unitInput')} value={input} onChange={setInput} />
      <p className="hint">{t('adv.unitHint')}</p>
      {r && !r.value && text.trim() && <p className="hint hint--error">{t(r.error === 'tempsum' ? 'adv.err.tempsum' : 'adv.err')}</p>}
      <OutputCard text={r?.value ?? ''} />
    </>
  )
}
