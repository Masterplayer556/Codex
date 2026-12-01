import { useDeferredValue, useMemo, useState } from 'react'
import {
  pigpenDecode,
  pigpenEncode,
  tokensFromString,
  tokensToString,
  type PigpenToken,
  type PigpenVariant,
} from '../../ciphers/pigpen'
import { PigpenKeyboard } from '../../components/pigpen/PigpenKeyboard'
import { PigpenText } from '../../components/pigpen/PigpenText'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { UmlautSetting } from '../../components/tool/UmlautSetting'
import { useLetterOptions } from '../../components/tool/useLetterOptions'
import { parseMode, useToolQuery } from '../../components/tool/useToolQuery'
import { useT } from '../../i18n/useT'
import { useHistoryRecorder } from '../../history/useHistory'

export default function PigpenPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>(parseMode(q.get('mode'), ['encrypt', 'decrypt']) as 'encrypt' | 'decrypt')
  const [variant, setVariant] = useState<PigpenVariant>(q.get('variant') === 'alternate' ? 'alternate' : 'classic')
  const [input, setInput] = useState(q.get('input') ?? '')
  const [symbols, setSymbols] = useState<PigpenToken[]>(() => tokensFromString(q.get('symbols') ?? ''))
  const { umlaut, setUmlaut } = useLetterOptions(q)
  const text = useDeferredValue(input)

  const encoded = useMemo(() => pigpenEncode(text, variant, umlaut), [text, variant, umlaut])
  const decoded = useMemo(() => pigpenDecode(symbols, variant), [symbols, variant])
  const other = useMemo(() => pigpenDecode(symbols, variant === 'classic' ? 'alternate' : 'classic'), [symbols, variant])

  const symbolText = tokensToString(symbols)
  useHistoryRecorder({
    tool: 'pigpen',
    mode,
    input: mode === 'encrypt' ? text : symbolText,
    output: mode === 'encrypt' ? (text.trim() ? tokensToString(encoded) : '') : decoded,
    params: mode === 'encrypt' ? { input: text, mode, variant, umlaut } : { symbols: symbolText, mode, variant },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.pigpen')} />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encrypt', label: `${t('mode.encrypt')}` },
          { value: 'decrypt', label: `${t('mode.decrypt')}` },
        ]}
      />

      {mode === 'encrypt' ? (
        <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      ) : (
        <div className="card input-card" aria-live="polite">
          <p className="label">{t('pigpen.input')}</p>
          <div className="pp-input">
            {symbols.length ? <PigpenText tokens={symbols} size={26} /> : <span className="hint">{t('pigpen.inputEmpty')}</span>}
          </div>
        </div>
      )}

      {mode === 'decrypt' && (
        <>
          <OutputCard text={decoded} workbench={{ input: tokensToString(symbols), op: 'pigpen-decode', params: { variant } }} />
          {symbols.length > 0 && (
            <p className="hint">
              {t('pigpen.otherVariant')}: <span className="mono">{other}</span>
            </p>
          )}
        </>
      )}
      {mode === 'decrypt' && (
        <PigpenKeyboard
          onSymbol={(code) => setSymbols((s) => [...s, { kind: 'symbol', code }])}
          onSpace={() => setSymbols((s) => [...s, { kind: 'char', ch: ' ' }])}
          onBackspace={() => setSymbols((s) => s.slice(0, -1))}
          onClear={() => setSymbols([])}
        />
      )}

      <div className="field">
        <Segmented
          label={t('opt.variant')}
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'classic', label: t('pigpen.classic') },
            { value: 'alternate', label: t('pigpen.alternate') },
          ]}
        />
        <p className="hint">{t(variant === 'classic' ? 'pigpen.hint.classic' : 'pigpen.hint.alternate')}</p>
      </div>

      {mode === 'encrypt' && (
        <>
          <UmlautSetting value={umlaut} onChange={setUmlaut} />
          {umlaut === 'with' && /[äöüßÄÖÜẞ]/.test(input) && <p className="hint">{t('pigpen.umlautWith')}</p>}
          <OutputCard
            label={t('pigpen.output')}
            text={encoded.length && text.trim() ? tokensToString(encoded) : ''}
            workbench={{ input: text, op: 'pigpen-encode', params: { variant, umlaut } }}
          >
            {text.trim() ? <PigpenText tokens={encoded} size={30} /> : undefined}
          </OutputCard>
        </>
      )}

    </div>
  )
}
