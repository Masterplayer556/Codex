import { useDeferredValue, useMemo, useState } from 'react'
import { columnarDecrypt, columnarEncrypt, columnarGrid, columnOrder } from '../../ciphers/columnar'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { parseMode, useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

export default function ColumnarPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>(parseMode(q.get('mode'), ['encrypt', 'decrypt']) as 'encrypt' | 'decrypt')
  const [input, setInput] = useState(q.get('input') ?? '')
  const [key, setKey] = useState(q.get('key') ?? '')
  const [spaces, setSpaces] = useState<'keep' | 'remove'>(q.get('spaces') === 'remove' ? 'remove' : 'keep')
  const text = useDeferredValue(input)
  const remove = spaces === 'remove'
  const output = useMemo(() => (mode === 'encrypt' ? columnarEncrypt(text, key, remove) : columnarDecrypt(text, key, remove)), [mode, text, key, remove])
  const order = useMemo(() => columnOrder(key), [key])
  const keyChars = useMemo(() => [...key.normalize('NFC').toUpperCase()].filter((c) => /\p{L}|\d/u.test(c)), [key])
  const plain = mode === 'encrypt' ? text : output
  const grid = useMemo(() => columnarGrid(plain, key, remove, 60), [plain, key, remove])

  useHistoryRecorder({ tool: 'columnar', mode, input: text, output, params: { input: text, mode, key, spaces } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.columnar')} info="columnar" />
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
      {order.length < 2 && <p className="hint">{t('opt.key.empty')}</p>}
      <Segmented
        label={t('opt.spaces')}
        value={spaces}
        onChange={setSpaces}
        options={[
          { value: 'keep', label: t('opt.spaces.keep') },
          { value: 'remove', label: t('opt.spaces.remove') },
        ]}
      />
      {order.length >= 2 && plain.trim() && (
        <figure className="display col-grid" aria-label={t('tool.columnar')}>
          <div className="col-grid__table" style={{ gridTemplateColumns: `repeat(${order.length}, minmax(1.6em, 1fr))` }} aria-hidden="true">
            {keyChars.map((c, i) => (
              <span key={`k${i}`} className="col-grid__key">
                {c}
                <small>{order.indexOf(i) + 1}</small>
              </span>
            ))}
            {grid.flatMap((row, r) => row.map((c, i) => <span key={`${r}-${i}`}>{c === ' ' ? '␣' : c}</span>))}
          </div>
        </figure>
      )}
      <OutputCard text={output} workbench={{ input: text, op: mode === 'decrypt' ? 'columnar-decrypt' : 'columnar-encrypt', params: { key, spaces } }} />
    </div>
  )
}
