import { useDeferredValue, useMemo, useState } from 'react'
import { substitutionAlphabet, substitutionDecrypt, substitutionEncrypt } from '../../ciphers/substitution'
import { Segmented } from '../../components/Segmented'
import { CandidateList } from '../../components/tool/CandidateList'
import { CrackButton } from '../../components/tool/CrackButton'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { parseMode, useToolQuery, type CipherMode } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'
import { softmax } from '../../lang/model'
import { useCompute } from '../../workers/useCompute'

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export default function SubstitutionPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<CipherMode>(parseMode(q.get('mode')))
  const [input, setInput] = useState(q.get('input') ?? '')
  const [key, setKey] = useState(q.get('key') ?? '')
  const [sel, setSel] = useState<number | null>(null)
  const text = useDeferredValue(input)
  const alpha = useMemo(() => substitutionAlphabet(key), [key])
  const output = useMemo(() => (mode === 'encrypt' ? substitutionEncrypt(text, key) : mode === 'decrypt' ? substitutionDecrypt(text, key) : ''), [mode, text, key])

  // Knacken dauert ein paar Sekunden: auf Knopfdruck
  const [job, setJob] = useState<string | null>(null)
  const { result: crack, pending } = useCompute('substitutionCrack', mode === 'crack' && job ? [job] : null, 0)
  const best = crack?.status === 'ok' ? crack.candidates[0] : undefined

  useHistoryRecorder({
    tool: 'substitution',
    mode,
    input: mode === 'crack' ? (job ?? '') : text,
    output: mode === 'crack' ? (best?.text ?? '') : output,
    params: { input: text, mode, key: mode === 'crack' && best ? best.key : key },
  })

  // Zwei Felder der Zuordnung antippen = diese beiden Geheimbuchstaben tauschen (zum Nachbessern nach dem Knacken)
  const tap = (i: number) => {
    if (sel === null) return setSel(i)
    const a = [...alpha]
    ;[a[sel], a[i]] = [a[i], a[sel]]
    setKey(a.join(''))
    setSel(null)
  }

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.substitution')} info="substitution" />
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
        <>
          <TextInputCard label={t('subst.key')} value={key} onChange={setKey} placeholder="GEHEIM · QWERTZUIOPASDFGHJKLYXCVBNM" single />
          <figure className="display subst-map" aria-label={`${t('subst.map')}: ${[...ABC].map((c, i) => `${c} ${alpha[i]}`).join(', ')}`}>
            <figcaption className="dtag">{t('subst.map')}</figcaption>
            <div className="subst-map__grid">
              {[...ABC].map((c, i) => (
                <button
                  key={c}
                  type="button"
                  className={`subst-map__cell${sel === i ? ' is-sel' : ''}`}
                  onClick={() => tap(i)}
                  aria-label={t('subst.cell', { p: c, c: alpha[i] })}
                  aria-pressed={sel === i}
                >
                  <span>{c}</span>
                  <span className="subst-map__c">{alpha[i]}</span>
                </button>
              ))}
            </div>
          </figure>
          <p className="hint">{t('subst.swapHint')}</p>
          <OutputCard
            text={output}
            workbench={{ input: text, op: mode === 'decrypt' ? 'substitution-decrypt' : 'substitution-encrypt', params: { key: alpha } }}
          />
        </>
      )}
      {mode === 'crack' && (
        <div className="stack" aria-busy={pending}>
          <p className="hint">{t('subst.crackHint')}</p>
          <CrackButton pending={pending} disabled={!/\p{L}/u.test(input)} onStart={() => setJob(input)} onCancel={() => setJob(null)} stale={!!job && job !== input} />
          {crack?.status === 'tooShort' && <p className="notice">{t('crack.tooShort', { n: crack.letters, min: crack.minLetters })}</p>}
          {crack?.status === 'ok' && best && (
            <CandidateList
              candidates={crack.candidates.map((c, i, all) => ({
                id: c.key,
                title: `${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')} · ${c.key}`,
                text: c.text,
                probability: softmax(all.map((x) => x.score * 40))[i],
              }))}
              onApply={(k) => {
                setKey(k)
                setInput(job ?? input)
                setMode('decrypt')
              }}
              workbench={{ input: job ?? '', op: 'substitution-decrypt', params: { key: best.key } }}
            />
          )}
          {crack?.status === 'ok' && <p className="hint">{t('subst.applyHint')}</p>}
        </div>
      )}
    </div>
  )
}
