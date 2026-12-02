import { KeywordGuess } from '../../components/tool/KeywordGuess'
import { useDeferredValue, useMemo, useState } from 'react'
import { cleanLetters, playfairDecrypt, playfairEncrypt, playfairSquare, type PlayfairMerge } from '../../ciphers/playfair'
import { Segmented } from '../../components/Segmented'
import { CandidateList } from '../../components/tool/CandidateList'
import { CrackButton } from '../../components/tool/CrackButton'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { parseMode, useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'
import { useCompute } from '../../workers/useCompute'

type Mode = 'encrypt' | 'decrypt' | 'crack'

export default function PlayfairPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<Mode>(parseMode(q.get('mode'), ['encrypt', 'decrypt', 'crack']) as Mode)
  const [input, setInput] = useState(q.get('input') ?? '')
  const [key, setKey] = useState(q.get('key') ?? '')
  const [merge, setMerge] = useState<PlayfairMerge>(q.get('merge') === 'q' ? 'q' : 'ij')
  const [fillers, setFillers] = useState<'remove' | 'keep'>(q.get('fillers') === 'keep' ? 'keep' : 'remove')
  const text = useDeferredValue(input)

  const square = useMemo(() => playfairSquare(key, merge), [key, merge])
  const keyLetters = useMemo(() => new Set(cleanLetters(key, merge)), [key, merge])
  const result = useMemo(() => {
    if (mode === 'crack' || !cleanLetters(text, merge)) return { output: '', error: false }
    try {
      const output = mode === 'encrypt' ? playfairEncrypt(text, { key, merge }) : playfairDecrypt(text, { key, merge, removeFillers: fillers === 'remove' })
      return { output, error: false }
    } catch {
      return { output: '', error: true }
    }
  }, [mode, text, key, merge, fillers])

  // Knacken dauert bis 20 s: erst auf Knopfdruck starten, mit dem Text von diesem Moment
  const [lang, setLang] = useState<'auto' | 'de' | 'en'>('auto')
  const [long, setLong] = useState<'20' | '60'>('20')
  const [job, setJob] = useState<{ text: string; merge: PlayfairMerge; seed: number; lang: 'auto' | 'de' | 'en'; ms: number } | null>(null)
  const { result: crack, pending, progress } = useCompute('playfairCrack', mode === 'crack' && job ? [job.text, job.merge, job.seed, job.lang, job.ms] : null, 0)
  const best = crack?.status === 'ok' ? crack.candidates[0] : undefined

  useHistoryRecorder({
    tool: 'playfair',
    mode,
    input: mode === 'crack' ? (job?.text ?? '') : text,
    output: mode === 'crack' ? (best?.text ?? '') : result.output,
    params: { input: text, mode, key, merge, fillers },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.playfair')} info="playfair" />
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
      {mode === 'crack' && (
        <div className="stack" aria-busy={pending}>
          <p className="hint">{t('pf.crackHint')}</p>
          <Segmented
            label={t('opt.language')}
            value={lang}
            onChange={setLang}
            options={[
              { value: 'auto', label: t('pf.lang.auto') },
              { value: 'de', label: t('crack.lang.de') },
              { value: 'en', label: t('crack.lang.en') },
            ]}
          />
          <Segmented
            label={t('pf.duration')}
            value={long}
            onChange={setLong}
            options={[
              { value: '20', label: t('pf.duration.short') },
              { value: '60', label: t('pf.duration.long') },
            ]}
          />
          <CrackButton
            pending={pending}
            disabled={!cleanLetters(input, merge)}
            onStart={() => setJob((j) => ({ text: input, merge, seed: (j?.seed ?? 12344) + 101, lang, ms: Number(long) * 1000 }))}
            onCancel={() => setJob(null)}
            progress={typeof progress === 'string' ? progress : null}
            stale={!!job && job.text !== input}
          />
          {crack?.status === 'tooShort' && <p className="notice">{t('crack.tooShort', { n: crack.letters, min: crack.minLetters })}</p>}
          {crack?.status === 'odd' && <p className="notice">{t('pf.odd', { n: crack.letters })}</p>}
          {crack?.status === 'ok' && crack.candidates.length === 0 && <p className="notice">{t('crack.none')}</p>}
          {crack?.status === 'ok' && best && (
            <>
              {!crack.solved && <p className="notice">{t('pf.crackUnsure')}</p>}
              <CandidateList
                candidates={crack.candidates.map((c) => ({
                  id: c.square,
                  title: `${t('pf.square')} ${c.square.slice(0, 5)}…${c.lang ? ` · ${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}` : ''}`,
                  text: c.text,
                  probability: c.probability,
                }))}
                onApply={(sq) => {
                  setKey(sq)
                  setMode('decrypt')
                }}
                workbench={{ input: job?.text ?? '', op: 'playfair-decrypt', params: { key: best.square, merge: job?.merge ?? merge, fillers: 'remove' } }}
              />
            </>
          )}
        </div>
      )}
      {mode !== 'crack' && <TextInputCard label={t('opt.key')} value={key} onChange={setKey} placeholder={t('opt.key.placeholder')} single />}
      {mode === 'decrypt' && <KeywordGuess cipher="playfair" input={input} onApply={setKey} />}
      {mode !== 'crack' && (
      <figure className="display pf-square" aria-label={`${t('pf.square')}: ${square.join(' ')}`}>
        <figcaption className="dtag">{t('pf.square')}</figcaption>
        <div className="pf-square__grid" aria-hidden="true">
          {square.map((c) => (
            <span key={c} className={keyLetters.has(c) ? 'is-key' : undefined}>
              {c}
            </span>
          ))}
        </div>
      </figure>
      )}
      <Segmented
        label={t('pf.merge')}
        value={merge}
        onChange={setMerge}
        options={[
          { value: 'ij', label: t('pf.ij') },
          { value: 'q', label: t('pf.q') },
        ]}
      />
      {mode === 'decrypt' && (
        <Segmented
          label={t('pf.fillers')}
          value={fillers}
          onChange={setFillers}
          options={[
            { value: 'remove', label: t('pf.fillers.remove') },
            { value: 'keep', label: t('pf.fillers.keep') },
          ]}
        />
      )}
      {result.error && (
        <p className="hint hint--error" role="alert">
          {t('err.playfair')}
        </p>
      )}
      {mode !== 'crack' && (
      <OutputCard
        text={result.output}
        workbench={{
          input: text,
          op: mode === 'decrypt' ? 'playfair-decrypt' : 'playfair-encrypt',
          params: mode === 'decrypt' ? { key, merge, fillers } : { key, merge },
        }}
      />
      )}
    </div>
  )
}
