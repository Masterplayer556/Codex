import { useDeferredValue, useMemo, useState } from 'react'
import { resolveAlphabet } from '../../ciphers/alphabet'
import { vigenereDecrypt, vigenereEncrypt, type VigenereVariant } from '../../ciphers/vigenere'
import { Segmented } from '../../components/Segmented'
import { AlphabetSetting } from '../../components/tool/AlphabetSetting'
import { CandidateList } from '../../components/tool/CandidateList'
import { FreqBars } from '../../components/tool/FreqBars'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { UmlautSetting } from '../../components/tool/UmlautSetting'
import { useLetterOptions } from '../../components/tool/useLetterOptions'
import { parseMode, useToolQuery, type CipherMode } from '../../components/tool/useToolQuery'
import { useT } from '../../i18n/useT'
import { useHistoryRecorder } from '../../history/useHistory'
import { useCompute } from '../../workers/useCompute'

export default function VigenerePage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<CipherMode>(parseMode(q.get('mode')))
  const [input, setInput] = useState(q.get('input') ?? '')
  const [key, setKey] = useState(q.get('key') ?? '')
  const qv = q.get('variant')
  const [variant, setVariant] = useState<VigenereVariant>(qv === 'autokey' || qv === 'beaufort' ? qv : 'classic')
  const { umlaut, setUmlaut, alphabet, setAlphabet } = useLetterOptions(q)
  const text = useDeferredValue(input)
  const chars = useMemo(() => resolveAlphabet({ umlaut, alphabet }).chars, [umlaut, alphabet])

  const output = useMemo(() => {
    const o = { umlaut, alphabet, key, variant }
    if (mode === 'encrypt') return vigenereEncrypt(text, o)
    if (mode === 'decrypt') return vigenereDecrypt(text, o)
    return ''
  }, [mode, text, umlaut, alphabet, key, variant])

  const { result: crack, pending } = useCompute(
    'vigenereCrack',
    mode === 'crack' && /\p{L}/u.test(input) ? [input, { umlaut, alphabet }] : null,
    300,
  )

  useHistoryRecorder({
    tool: 'vigenere',
    mode,
    input: text,
    output: mode === 'crack' ? (crack?.status === 'ok' ? (crack.candidates[0]?.text ?? '') : '') : output,
    params: { input: text, mode, key, variant, umlaut, ...(alphabet ? { alphabet } : {}) },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.vigenere')} info="vigenere" />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encrypt', label: t('mode.encrypt') },
          { value: 'decrypt', label: t('mode.decrypt') },
          ...(variant === 'classic' ? [{ value: 'crack' as const, label: t('mode.crack') }] : []),
        ]}
      />
      <Segmented
        label={t('opt.variant')}
        value={variant}
        onChange={(v) => {
          setVariant(v)
          if (v !== 'classic' && mode === 'crack') setMode('decrypt')
        }}
        options={[
          { value: 'classic', label: t('vig.classic') },
          { value: 'autokey', label: t('vig.autokey') },
          { value: 'beaufort', label: t('vig.beaufort') },
        ]}
      />
      {variant !== 'classic' && <p className="hint">{t('vig.crackOnly')}</p>}
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      {mode !== 'crack' && (
        <>
          <TextInputCard label={t('opt.key')} value={key} onChange={setKey} placeholder={t('opt.key.placeholder')} single />
          {!key.trim() && <p className="hint">{t('opt.key.empty')}</p>}
        </>
      )}
      <UmlautSetting value={umlaut} onChange={setUmlaut} />
      <AlphabetSetting value={alphabet} onChange={setAlphabet} defaultLabel={umlaut === 'with' ? 'A–Z ÄÖÜß' : 'A–Z'} />

      {mode !== 'crack' && (
        <OutputCard
          text={output}
          workbench={{ input: text, op: mode === 'decrypt' ? 'vigenere-decrypt' : 'vigenere-encrypt', params: { key, variant, umlaut } }}
        />
      )}
      {mode !== 'crack' && output && chars.length <= 60 && <FreqBars text={output} chars={chars} />}
      {mode === 'crack' && (
        <div className="stack" aria-busy={pending}>
          {!/\p{L}/u.test(input) && <p className="empty">{t('crack.empty')}</p>}
          {/\p{L}/u.test(input) && !crack && <p className="hint">{t('crack.working')}</p>}
          {crack?.status === 'tooShort' && (
            <p className="notice">{t('crack.tooShort', { n: crack.letters, min: crack.minLetters })}</p>
          )}
          {crack?.status === 'ok' && (
            <>
              {crack.candidates[0].probability < 0.6 && <p className="notice">{t('crack.uncertain')}</p>}
              <CandidateList
                candidates={crack.candidates.map((c) => ({
                  id: c.key,
                  title: `${t('crack.key', { k: c.key })} · ${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}`,
                  text: c.text,
                  probability: c.probability,
                }))}
                onApply={(k) => {
                  setKey(k)
                  setMode('decrypt')
                }}
                workbench={{ input: text, op: 'vigenere-decrypt', params: { key: crack.candidates[0].key, umlaut } }}
              />
              <details className="card details">
                <summary>{t('crack.keyLengths')}</summary>
                <table className="kl-table mono">
                  <thead>
                    <tr>
                      <th scope="col">L</th>
                      <th scope="col">IoC</th>
                      <th scope="col">Kasiski</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...crack.keyLengths]
                      .sort((a, b) => b.ioc - a.ioc)
                      .slice(0, 6)
                      .map((k) => (
                        <tr key={k.length}>
                          <td>{k.length}</td>
                          <td>{k.ioc.toFixed(4)}</td>
                          <td>{Math.round(k.kasiski * 100)} %</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                <p className="hint">{t('crack.longKeyHint')}</p>
              </details>
            </>
          )}
        </div>
      )}
    </div>
  )
}
