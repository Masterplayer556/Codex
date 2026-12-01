import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  antiderivative,
  definiteExact,
  derivative,
  gcd,
  integrateNumeric,
  isPrime,
  lcm,
  matrixOp,
  parseIntegerList,
  parseMatrix,
  parseNumberList,
  primeFactors,
  solveEquations,
  stats,
  unitCalc,
  type MatrixOp,
  type Solution,
} from '../../calc/advanced'
import { calculate, math } from '../../calc/engine'
import { formatNumber, groupThousands, superscript } from '../../calc/format'
import { CalcModeSelect } from '../../components/calc/CalcModeSelect'
import { OutputCard } from '../../components/tool/OutputCard'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'
import { useSettings } from '../../settings/useSettings'

type Section = 'solve' | 'calculus' | 'matrix' | 'complex' | 'stats' | 'primes' | 'units'
const SECTIONS: Section[] = ['solve', 'calculus', 'matrix', 'complex', 'stats', 'primes', 'units']

function Field({ id, label, value, onChange, multiline, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; multiline?: boolean; placeholder?: string }) {
  const common = { id, value, placeholder, autoCapitalize: 'off', autoCorrect: 'off', spellCheck: false, className: 'input-card__field' }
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
      {section === 'calculus' && <CalculusPanel />}
      {section === 'matrix' && <MatrixPanel />}
      {section === 'complex' && <ComplexPanel />}
      {section === 'stats' && <StatsPanel />}
      {section === 'primes' && <PrimesPanel />}
      {section === 'units' && <UnitsPanel />}
    </div>
  )
}

function SolvePanel({ initial }: { initial: string }) {
  const t = useT()
  const [input, setInput] = useState(initial)
  const text = useDeferredValue(input)
  const [state, setState] = useState<{ key: string; sol: Solution | null; error: boolean } | null>(null)
  useEffect(() => {
    if (!text.trim()) return
    let alive = true
    const id = setTimeout(() => {
      solveEquations(text).then(
        (sol) => alive && setState({ key: text, sol, error: false }),
        () => alive && setState({ key: text, sol: null, error: true }),
      )
    }, 250)
    return () => {
      alive = false
      clearTimeout(id)
    }
  }, [text])
  const current = state?.key === text ? state : null
  const out = current?.sol ? current.sol.vars.map((v) => `${v.name} = ${v.values.join(', ')}`).join('\n') : ''
  useHistoryRecorder({ tool: 'advanced', mode: 'solve', input: text, output: out, params: { section: 'solve', input: text } })
  return (
    <>
      <Field id="adv-eq" label={t('adv.equations')} value={input} onChange={setInput} multiline />
      <p className="hint">{t('adv.solveHint')}</p>
      <OutputCard label={t('adv.solutions')} text={out}>
        {current?.error ? <span className="output-card__empty">{t('adv.noSolution')}</span> : undefined}
      </OutputCard>
    </>
  )
}

function CalculusPanel() {
  const t = useT()
  const [f, setF] = useState('x^2*sin(x)')
  const [a, setA] = useState('0')
  const [b, setB] = useState('π')
  const fx = useDeferredValue(f)
  const deriv = useMemo(() => {
    try {
      return derivative(fx)
    } catch {
      return null
    }
  }, [fx])
  const bounds = useMemo(() => {
    const r = (s: string) => calculate(s, { angle: 'rad' })
    const ra = r(a)
    const rb = r(b)
    return ra.ok && rb.ok && ra.numeric !== null && rb.numeric !== null ? [ra.numeric, rb.numeric] : null
  }, [a, b])
  const numeric = useMemo(() => {
    if (!bounds) return null
    try {
      return integrateNumeric(fx, bounds[0], bounds[1])
    } catch {
      return null
    }
  }, [fx, bounds])
  const [sym, setSym] = useState<{ key: string; F: string | null; exact: string | null } | null>(null)
  useEffect(() => {
    let alive = true
    const key = `${fx}|${a}|${b}|${numeric}`
    void (async () => {
      const F = await antiderivative(fx).catch(() => null)
      const exact = numeric !== null ? await definiteExact(fx, a, b, numeric).catch(() => null) : null
      if (alive) setSym({ key, F, exact })
    })()
    return () => {
      alive = false
    }
  }, [fx, a, b, numeric])
  useHistoryRecorder({ tool: 'advanced', mode: 'calculus', input: fx, output: deriv ?? '', params: { section: 'calculus', input: fx } })
  return (
    <>
      <Field id="adv-f" label={t('adv.function')} value={f} onChange={setF} />
      <div className="card">
        <Rows
          rows={[
            [t('adv.derivative'), deriv ?? '—'],
            [t('adv.antiderivative'), sym ? (sym.F ? `${sym.F} + C` : t('adv.noClosed')) : '…'],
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
        text={numeric !== null ? (sym?.exact ? `${sym.exact} ≈ ${fmt(numeric)}` : fmt(numeric)) : ''}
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
  const res = useMemo(() => {
    try {
      const A = parseMatrix(a)
      const B = needsB ? parseMatrix(b) : undefined
      return { value: matrixOp(op, A, B), error: null as MessageKey | null }
    } catch (e) {
      const m = (e as Error).message
      return { value: null, error: (m === 'singular' ? 'adv.err.singular' : m === 'shape' || m === 'empty' ? 'adv.err.shape' : 'adv.err.dims') as MessageKey }
    }
  }, [a, b, op, needsB])
  const text = res.value === null ? '' : typeof res.value === 'number' ? fmt(res.value) : JSON.stringify(res.value)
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
      {res.error && <p className="hint hint--error">{t(res.error)}</p>}
      <OutputCard text={text}>
        {res.value === null ? undefined : typeof res.value === 'number' ? fmt(res.value) : Array.isArray(res.value[0]) ? <MatrixView m={res.value as number[][]} /> : (res.value as number[]).map(fmt).join(', ')}
      </OutputCard>
    </>
  )
}

function ComplexPanel() {
  const t = useT()
  const { settings } = useSettings()
  const [input, setInput] = useState('(3+4i)*(1-2i)')
  const text = useDeferredValue(input)
  const r = useMemo(() => calculate(text, { angle: settings.angle }), [text, settings.angle])
  const polar = useMemo(() => {
    if (!r.ok) return null
    const z = math.complex(r.value as never)
    const mag = math.abs(z) as unknown as number
    const arg = math.arg(z) as unknown as number
    const a = settings.angle === 'deg' ? (arg * 180) / Math.PI : arg
    return `${fmt(mag)} ∠ ${fmt(a)}${settings.angle === 'deg' ? '°' : ' rad'}`
  }, [r, settings.angle])
  return (
    <>
      <Field id="adv-c" label={t('adv.complexInput')} value={input} onChange={setInput} />
      <p className="hint">{t('adv.complexHint')}</p>
      <div className="card">
        <Rows
          rows={[
            [t('adv.cartesian'), r.ok ? r.display : '—'],
            [t('adv.polar'), polar ?? '—'],
          ]}
        />
      </div>
    </>
  )
}

function StatsPanel() {
  const t = useT()
  const [input, setInput] = useState('2 4 4 4 5 5 7 9')
  const text = useDeferredValue(input)
  const s = useMemo(() => {
    try {
      return stats(parseNumberList(text))
    } catch {
      return null
    }
  }, [text])
  useHistoryRecorder({ tool: 'advanced', mode: 'stats', input: text, output: s ? `x̄ = ${fmt(s.mean)}, s = ${fmt(s.sdSample)}` : '', params: { section: 'stats' } })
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
        text.trim() && <p className="hint hint--error">{t('adv.err')}</p>
      )}
    </>
  )
}

function PrimesPanel() {
  const t = useT()
  const [input, setInput] = useState('360 84')
  const text = useDeferredValue(input)
  const res = useMemo(() => {
    try {
      const nums = parseIntegerList(text)
      if (!nums.length) return null
      const rows: [string, string][] = nums
        .filter((n) => n >= 2n)
        .map((n) => {
          const f = primeFactors(n)
          const s = isPrime(n) ? t('adv.prime') : f.map(([p, e]) => groupThousands(p.toString()) + (e > 1 ? superscript(String(e)) : '')).join(' · ')
          return [groupThousands(n.toString()), s]
        })
      if (nums.length > 1) {
        rows.push([t('adv.gcd'), groupThousands(nums.reduce(gcd).toString())])
        rows.push([t('adv.lcm'), groupThousands(nums.reduce(lcm).toString())])
      }
      return { rows, error: null as MessageKey | null }
    } catch (e) {
      return { rows: [], error: ((e as Error).message === 'tooLarge' ? 'adv.err.tooLarge' : 'adv.err') as MessageKey }
    }
  }, [text, t])
  useHistoryRecorder({ tool: 'advanced', mode: 'primes', input: text, output: res?.rows.map((r) => r.join(' = ')).join('; ') ?? '', params: { section: 'primes' } })
  return (
    <>
      <Field id="adv-p" label={t('adv.integers')} value={input} onChange={setInput} />
      <p className="hint">{t('adv.primesHint')}</p>
      {res?.error && <p className="hint hint--error">{t(res.error)}</p>}
      {res && res.rows.length > 0 && (
        <div className="card">
          <Rows rows={res.rows} />
        </div>
      )}
    </>
  )
}

function UnitsPanel() {
  const t = useT()
  const [input, setInput] = useState('5 km/h to m/s')
  const text = useDeferredValue(input)
  const res = useMemo(() => {
    try {
      return unitCalc(text)
    } catch {
      return null
    }
  }, [text])
  useHistoryRecorder({ tool: 'advanced', mode: 'units', input: text, output: res ?? '', params: { section: 'units' } })
  return (
    <>
      <Field id="adv-u" label={t('adv.unitInput')} value={input} onChange={setInput} />
      <p className="hint">{t('adv.unitHint')}</p>
      {!res && text.trim() && <p className="hint hint--error">{t('adv.err')}</p>}
      <OutputCard text={res ?? ''} />
    </>
  )
}
