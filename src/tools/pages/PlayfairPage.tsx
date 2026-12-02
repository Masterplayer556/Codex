import { useDeferredValue, useMemo, useState } from 'react'
import { cleanLetters, playfairDecrypt, playfairEncrypt, playfairSquare, type PlayfairMerge } from '../../ciphers/playfair'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { parseMode, useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

export default function PlayfairPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>(parseMode(q.get('mode'), ['encrypt', 'decrypt']) as 'encrypt' | 'decrypt')
  const [input, setInput] = useState(q.get('input') ?? '')
  const [key, setKey] = useState(q.get('key') ?? '')
  const [merge, setMerge] = useState<PlayfairMerge>(q.get('merge') === 'q' ? 'q' : 'ij')
  const [fillers, setFillers] = useState<'remove' | 'keep'>(q.get('fillers') === 'keep' ? 'keep' : 'remove')
  const text = useDeferredValue(input)

  const square = useMemo(() => playfairSquare(key, merge), [key, merge])
  const keyLetters = useMemo(() => new Set(cleanLetters(key, merge)), [key, merge])
  const result = useMemo(() => {
    if (!cleanLetters(text, merge)) return { output: '', error: false }
    try {
      const output = mode === 'encrypt' ? playfairEncrypt(text, { key, merge }) : playfairDecrypt(text, { key, merge, removeFillers: fillers === 'remove' })
      return { output, error: false }
    } catch {
      return { output: '', error: true }
    }
  }, [mode, text, key, merge, fillers])

  useHistoryRecorder({ tool: 'playfair', mode, input: text, output: result.output, params: { input: text, mode, key, merge, fillers } })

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
        ]}
      />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      <TextInputCard label={t('opt.key')} value={key} onChange={setKey} placeholder={t('opt.key.placeholder')} single />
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
      <OutputCard
        text={result.output}
        workbench={{
          input: text,
          op: mode === 'decrypt' ? 'playfair-decrypt' : 'playfair-encrypt',
          params: mode === 'decrypt' ? { key, merge, fillers } : { key, merge },
        }}
      />
    </div>
  )
}
