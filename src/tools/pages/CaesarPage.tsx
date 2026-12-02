import { useDeferredValue, useMemo, useState } from 'react'
import { resolveAlphabet } from '../../ciphers/alphabet'
import { caesarCrack, caesarDecrypt, caesarEncrypt } from '../../ciphers/caesar'
import { Segmented } from '../../components/Segmented'
import { AlphabetSetting } from '../../components/tool/AlphabetSetting'
import { CandidateList } from '../../components/tool/CandidateList'
import { OutputCard } from '../../components/tool/OutputCard'
import { FreqBars } from '../../components/tool/FreqBars'
import { Rotor } from '../../components/tool/Rotor'
import { Stepper } from '../../components/tool/Stepper'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { UmlautSetting } from '../../components/tool/UmlautSetting'
import { useLetterOptions } from '../../components/tool/useLetterOptions'
import { parseMode, useToolQuery, type CipherMode } from '../../components/tool/useToolQuery'
import { useT } from '../../i18n/useT'
import { useHistoryRecorder } from '../../history/useHistory'

const hasLetters = (s: string) => /\p{L}/u.test(s)

export default function CaesarPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<CipherMode>(parseMode(q.get('mode')))
  const [input, setInput] = useState(q.get('input') ?? '')
  const [shiftRaw, setShift] = useState(Number(q.get('shift')) || 3)
  const { umlaut, setUmlaut, alphabet, setAlphabet } = useLetterOptions(q)

  const abc = useMemo(() => resolveAlphabet({ umlaut, alphabet }), [umlaut, alphabet])
  const size = abc.size
  const shift = Math.min(size - 1, Math.max(1, shiftRaw))
  const text = useDeferredValue(input)

  const output = useMemo(() => {
    const o = { umlaut, alphabet, shift }
    if (mode === 'encrypt') return caesarEncrypt(text, o)
    if (mode === 'decrypt') return caesarDecrypt(text, o)
    return ''
  }, [mode, text, umlaut, alphabet, shift])

  const crack = useMemo(
    () => (mode === 'crack' && hasLetters(text) ? caesarCrack(text, { umlaut, alphabet }) : null),
    [mode, text, umlaut, alphabet],
  )

  useHistoryRecorder({
    tool: 'caesar',
    mode,
    input: text,
    output: mode === 'crack' ? (crack?.[0]?.text ?? '') : output,
    params: { input: text, mode, shift: String(shift), umlaut, ...(alphabet ? { alphabet } : {}) },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.caesar')} info="caesar" />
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
        <section className="card plate rotor-card" aria-label={t('opt.shift')}>
          {size <= 60 && <Rotor chars={abc.chars} shift={shift} onChange={setShift} decrypt={mode === 'decrypt'} />}
          <Stepper label={t('opt.shift')} value={shift} min={1} max={size - 1} onChange={setShift} />
        </section>
      )}
      <UmlautSetting value={umlaut} onChange={setUmlaut} />
      <AlphabetSetting value={alphabet} onChange={setAlphabet} defaultLabel={umlaut === 'with' ? 'A–Z ÄÖÜß' : 'A–Z'} />

      {mode !== 'crack' && (
        <OutputCard
          text={output}
          workbench={{ input: text, op: mode === 'decrypt' ? 'caesar-decrypt' : 'caesar-encrypt', params: { shift: String(shift), umlaut } }}
        />
      )}
      {mode !== 'crack' && output && size <= 60 && <FreqBars text={output} chars={abc.chars} />}
      {mode === 'crack' &&
        (crack ? (
          <CandidateList
            candidates={crack.map((c) => ({
              id: String(c.shift),
              title: `${t('crack.shift', { n: c.shift })} · ${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}`,
              text: c.text,
              probability: c.probability,
            }))}
            onApply={(id) => {
              setShift(Number(id))
              setMode('decrypt')
            }}
            workbench={{ input: text, op: 'caesar-decrypt', params: { shift: String(crack[0].shift), umlaut } }}
          />
        ) : (
          <p className="empty">{t('crack.empty')}</p>
        ))}
    </div>
  )
}
