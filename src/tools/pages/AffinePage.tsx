import { useDeferredValue, useMemo, useState } from 'react'
import { affineDecrypt, affineEncrypt, validA } from '../../ciphers/affine'
import { useCompute } from '../../workers/useCompute'
import { resolveAlphabet } from '../../ciphers/alphabet'
import { Segmented } from '../../components/Segmented'
import { AlphabetSetting } from '../../components/tool/AlphabetSetting'
import { CandidateList } from '../../components/tool/CandidateList'
import { OutputCard } from '../../components/tool/OutputCard'
import { Stepper } from '../../components/tool/Stepper'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { UmlautSetting } from '../../components/tool/UmlautSetting'
import { useLetterOptions } from '../../components/tool/useLetterOptions'
import { parseMode, useToolQuery, type CipherMode } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

export default function AffinePage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<CipherMode>(parseMode(q.get('mode')))
  const [input, setInput] = useState(q.get('input') ?? '')
  const [aRaw, setA] = useState(Number(q.get('a')) || 5)
  const [bRaw, setB] = useState(Number(q.get('b')) || 8)
  const { umlaut, setUmlaut, alphabet, setAlphabet } = useLetterOptions(q)
  const text = useDeferredValue(input)
  const n = resolveAlphabet({ umlaut, alphabet }).size
  const as = useMemo(() => validA(n), [n])
  const a = as.includes(aRaw) ? aRaw : as[Math.min(2, as.length - 1)] ?? 1
  const b = Math.min(n - 1, Math.max(0, bRaw))

  const output = useMemo(() => {
    const o = { a, b, umlaut, alphabet }
    if (mode === 'encrypt') return affineEncrypt(text, o)
    if (mode === 'decrypt') return affineDecrypt(text, o)
    return ''
  }, [mode, text, a, b, umlaut, alphabet])
  // Knacken im Worker (312 Schlüssel, sonst ~250 ms Verzögerung pro Tastendruck)
  const { result: crack } = useCompute('affineCrack', mode === 'crack' && /\p{L}/u.test(text) ? [text, { umlaut, alphabet }] : null, 200)

  useHistoryRecorder({
    tool: 'affine',
    mode,
    input: text,
    output: mode === 'crack' ? (crack?.[0]?.text ?? '') : output,
    params: { input: text, mode, a: String(a), b: String(b), umlaut, ...(alphabet ? { alphabet } : {}) },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.affine')} info="affine" />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encrypt', label: t('mode.encrypt') },
          { value: 'decrypt', label: t('mode.decrypt') },
          { value: 'crack', label: t('mode.crack') },
        ]}
      />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      {mode !== 'crack' && (
        <section className="card plate affine-keys" aria-label={`${t('opt.a')}, ${t('opt.b')}`}>
          <div className="field">
            <label htmlFor="affine-a" className="label">
              {t('opt.a')}
            </label>
            <select id="affine-a" className="select mono" value={a} onChange={(e) => setA(Number(e.target.value))}>
              {as.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>
          <Stepper label={t('opt.b')} value={b} min={0} max={n - 1} onChange={setB} />
          <p className="rotor-map mono affine-formula" aria-hidden="true">
            y = {a}·x + {b} mod {n}
          </p>
        </section>
      )}
      <UmlautSetting value={umlaut} onChange={setUmlaut} />
      <AlphabetSetting value={alphabet} onChange={setAlphabet} defaultLabel={umlaut === 'with' ? 'A–Z ÄÖÜß' : 'A–Z'} />
      {mode !== 'crack' && (
        <OutputCard text={output} workbench={{ input: text, op: mode === 'decrypt' ? 'affine-decrypt' : 'affine-encrypt', params: { a: String(a), b: String(b), umlaut } }} />
      )}
      {mode === 'crack' &&
        (crack?.length ? (
          <CandidateList
            candidates={crack.slice(0, 30).map((c) => ({
              id: `${c.a},${c.b}`,
              title: `${t('crack.ab', { a: c.a, b: c.b })} · ${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}`,
              text: c.text,
              probability: c.probability,
            }))}
            onApply={(id) => {
              const [x, y] = id.split(',').map(Number)
              setA(x)
              setB(y)
              setMode('decrypt')
            }}
            workbench={{ input: text, op: 'affine-decrypt', params: { a: String(crack[0].a), b: String(crack[0].b), umlaut } }}
          />
        ) : (
          <p className="empty">{t('crack.empty')}</p>
        ))}
    </div>
  )
}
