import { ChevronDown, ChevronUp } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { enigma, letter, parsePlugboard, ROTOR_NAMES, type EnigmaSettings, type ReflectorName, type RotorName } from '../../ciphers/enigma'
import { Segmented } from '../../components/Segmented'
import { CandidateList } from '../../components/tool/CandidateList'
import { CrackButton } from '../../components/tool/CrackButton'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'
import { softmax } from '../../lang/model'
import { useCompute } from '../../workers/useCompute'
import type { EnigmaCrackRequest } from '../../workers/ops'

const LAMP_ROWS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML']
type Triple = [number, number, number]

const lettersOf = (s: string | null, fallback: Triple): Triple => {
  const l = [...(s ?? '').toUpperCase().replace(/[^A-Z]/g, '')].map((c) => c.charCodeAt(0) - 65)
  return l.length === 3 ? (l as Triple) : fallback
}
const rotorsOf = (s: string | null): [RotorName, RotorName, RotorName] => {
  const r = (s ?? '').toUpperCase().split(/[\s,-]+/).filter((x): x is RotorName => (ROTOR_NAMES as string[]).includes(x))
  return r.length === 3 ? (r as [RotorName, RotorName, RotorName]) : ['I', 'II', 'III']
}
const show = (p: Triple) => p.map(letter).join('')

export default function EnigmaPage() {
  const t = useT()
  const q = useToolQuery()
  const [input, setInput] = useState(q.get('input') ?? '')
  const [rotors, setRotors] = useState(rotorsOf(q.get('rotors')))
  const [reflector, setReflector] = useState<ReflectorName>(q.get('reflector') === 'C' ? 'C' : 'B')
  const [rings, setRings] = useState<Triple>(lettersOf(q.get('rings'), [0, 0, 0]))
  const [positions, setPositions] = useState<Triple>(lettersOf(q.get('positions'), [0, 0, 0]))
  const [plugboard, setPlugboard] = useState(q.get('plugboard') ?? '')
  const text = useDeferredValue(input)
  const [mode, setMode] = useState<'type' | 'crack'>(q.get('mode') === 'crack' ? 'crack' : 'type')
  const [crib, setCrib] = useState(q.get('crib') ?? '')
  const [cribPos, setCribPos] = useState('')
  const [rotorSet, setRotorSet] = useState<'3' | '5'>('3')
  const [reflSet, setReflSet] = useState<'B' | 'BC'>('B')
  // Knacken kann Sekunden dauern: erst auf Knopfdruck, mit den Eingaben von diesem Moment
  const [job, setJob] = useState<{ text: string; o: EnigmaCrackRequest } | null>(null)
  const { result: crack, pending } = useCompute('enigmaCrack', mode === 'crack' && job ? [job.text, job.o] : null, 0)
  const startCrack = () =>
    setJob({
      text: input,
      o: {
        crib,
        offset: /^\d+$/.test(cribPos.trim()) ? Number(cribPos) - 1 : null,
        rotors: rotorSet === '3' ? ['I', 'II', 'III'] : [...ROTOR_NAMES],
        reflectors: reflSet === 'B' ? ['B'] : ['B', 'C'],
      },
    })

  const plugOk = parsePlugboard(plugboard) !== null
  const settings: EnigmaSettings = useMemo(
    () => ({ rotors, reflector, rings, positions, plugboard: plugOk ? plugboard : '' }),
    [rotors, reflector, rings, positions, plugboard, plugOk],
  )
  const result = useMemo(() => enigma(text, settings), [text, settings])
  const lastLamp = [...result.output].reverse().find((c) => /[A-Z]/.test(c))

  const params = { input: text, rotors: rotors.join(' '), reflector, rings: show(rings), positions: show(positions), plugboard }
  const best = crack?.status === 'ok' ? crack.results[0] : undefined
  useHistoryRecorder({
    tool: 'enigma',
    mode,
    input: mode === 'crack' ? (job?.text ?? '') : text,
    output: mode === 'crack' ? (best?.text ?? '') : result.output,
    params: mode === 'crack' && best ? { ...params, input: job?.text ?? '', rotors: best.rotors.join(' '), reflector: best.reflector, rings: 'AAA', positions: show(best.positions), plugboard: best.plugboard } : params,
  })

  const turn = (i: number, d: 1 | -1) => setPositions((p) => p.map((v, j) => (j === i ? (v + d + 26) % 26 : v)) as Triple)

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.enigma')} info="enigma" />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'type', label: t('enigma.mode.type') },
          { value: 'crack', label: t('mode.crack') },
        ]}
      />

      {mode === 'crack' && (
        <div className="stack" aria-busy={pending}>
          <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
          <TextInputCard label={t('enigma.crib')} value={crib} onChange={setCrib} placeholder="WETTERBERICHT" single />
          <TextInputCard label={t('enigma.cribPos')} value={cribPos} onChange={setCribPos} placeholder={t('enigma.cribPos.any')} single inputMode="numeric" />
          <Segmented
            label={t('opt.rotors')}
            value={rotorSet}
            onChange={setRotorSet}
            options={[
              { value: '3', label: 'I–III' },
              { value: '5', label: 'I–V' },
            ]}
          />
          <Segmented
            label={t('opt.reflector')}
            value={reflSet}
            onChange={setReflSet}
            options={[
              { value: 'B', label: 'UKW B' },
              { value: 'BC', label: 'B + C' },
            ]}
          />
          <p className="hint">{t(crib.replace(/[^A-Za-z]/g, '').length >= 4 ? 'enigma.crackCrib' : 'enigma.crackIoc')}</p>
          <CrackButton pending={pending} disabled={!/[A-Za-z]/.test(input)} onStart={startCrack} onCancel={() => setJob(null)} stale={!!job && job.text !== input} />
          {crack?.status === 'tooShort' && <p className="notice">{t('enigma.tooShort', { n: crack.letters, min: crack.minLetters })}</p>}
          {crack?.status === 'ok' && crack.results.length === 0 && <p className="notice">{t('enigma.noHit')}</p>}
          {crack?.status === 'ok' && best && (
            <>
              <CandidateList
                candidates={crack.results.map((r, i, all) => ({
                  id: String(i),
                  title: `${r.rotors.join('-')} · ${r.reflector} · ${show(r.positions)}${r.plugboard ? ` · ${r.plugboard}` : ''}`,
                  text: r.text,
                  probability: softmax(all.map((x) => x.score))[i],
                }))}
                onApply={(id) => {
                  const r = crack.results[Number(id)]
                  setRotors(r.rotors)
                  setReflector(r.reflector)
                  setRings([0, 0, 0])
                  setPositions(r.positions)
                  setPlugboard(r.plugboard)
                  setInput(job?.text ?? input)
                  setMode('type')
                }}
                workbench={{
                  input: job?.text ?? '',
                  op: 'enigma',
                  params: { rotors: best.rotors.join(' '), reflector: best.reflector, rings: 'AAA', positions: show(best.positions), plugboard: best.plugboard },
                }}
              />
              <p className="hint">{t('enigma.applyHint')}</p>
            </>
          )}
        </div>
      )}

      {mode === 'type' && (
      <>
      <section className="card plate enigma" aria-label={t('enigma.window')}>
        <div className="enigma__rotors">
          {[0, 1, 2].map((i) => (
            <div key={i} className="enigma__rotor">
              <button type="button" className="keycap-btn" aria-label={t('enigma.up', { n: i + 1 })} onClick={() => turn(i, 1)}>
                <ChevronUp size={20} aria-hidden="true" />
              </button>
              <div className="enigma__window" aria-live="polite" aria-label={`${t('enigma.rotor', { n: i + 1 })}: ${letter(positions[i])}`}>
                <span className="enigma__prev" aria-hidden="true">
                  {letter(positions[i] - 1)}
                </span>
                <span className="enigma__cur">{letter(positions[i])}</span>
                <span className="enigma__next" aria-hidden="true">
                  {letter(positions[i] + 1)}
                </span>
              </div>
              <button type="button" className="keycap-btn" aria-label={t('enigma.down', { n: i + 1 })} onClick={() => turn(i, -1)}>
                <ChevronDown size={20} aria-hidden="true" />
              </button>
              <label className="sr-only" htmlFor={`rotor-${i}`}>
                {t('enigma.rotor', { n: i + 1 })}
              </label>
              <select
                id={`rotor-${i}`}
                className="select enigma__select"
                value={rotors[i]}
                onChange={(e) => setRotors((r) => r.map((x, j) => (j === i ? (e.target.value as RotorName) : x)) as [RotorName, RotorName, RotorName])}
              >
                {ROTOR_NAMES.map((n) => (
                  <option key={n} value={n} disabled={rotors.includes(n) && rotors[i] !== n}>
                    {n}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor={`ring-${i}`}>
                {`${t('opt.rings')} ${i + 1}`}
              </label>
              <select
                id={`ring-${i}`}
                className="select enigma__select"
                value={rings[i]}
                onChange={(e) => setRings((r) => r.map((x, j) => (j === i ? Number(e.target.value) : x)) as Triple)}
              >
                {Array.from({ length: 26 }, (_, k) => (
                  <option key={k} value={k}>
                    {`${letter(k)} · ${String(k + 1).padStart(2, '0')}`}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <p className="hint enigma__legend">
          {t('opt.rotors')} · {t('opt.rings')}
        </p>
        <button type="button" className="btn btn--secondary" onClick={() => setPositions([0, 0, 0])}>
          {t('enigma.reset')}: AAA
        </button>
      </section>

      <Segmented
        label={t('opt.reflector')}
        value={reflector}
        onChange={setReflector}
        options={[
          { value: 'B', label: 'UKW B' },
          { value: 'C', label: 'UKW C' },
        ]}
      />
      <TextInputCard label={t('opt.plugboard')} value={plugboard} onChange={setPlugboard} placeholder="AB CD EF" single />
      {!plugOk && (
        <p className="hint hint--error" role="alert">
          {t('err.plugboard')}
        </p>
      )}

      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />

      <figure className="display lampboard" aria-label={`${t('enigma.lamps')}: ${lastLamp ?? '–'}`}>
        <figcaption className="dtag">{t('enigma.lamps')}</figcaption>
        {LAMP_ROWS.map((row) => (
          <div key={row} className="lampboard__row" aria-hidden="true">
            {[...row].map((c) => (
              <span key={c} className={`lamp${c === lastLamp ? ' is-lit' : ''}`}>
                {c}
              </span>
            ))}
          </div>
        ))}
      </figure>

      <OutputCard text={result.output} workbench={{ input: text, op: 'enigma', params: { rotors: params.rotors, reflector, rings: params.rings, positions: params.positions, plugboard } }} />
      {text && <p className="hint">{t('enigma.after', { p: show(result.positions) })}</p>}
      </>
      )}
    </div>
  )
}
