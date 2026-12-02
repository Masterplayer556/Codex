import { useDeferredValue, useMemo, useState, type ReactNode } from 'react'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader, type InfoId } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'
import type { Params } from '../../workbench/ops'

export interface OptionDef {
  key: string
  label: MessageKey
  options: { value: string; label: MessageKey }[]
}

export interface ConverterConfig {
  tool: string
  title: MessageKey
  modes: [{ value: string; label: MessageKey }, { value: string; label: MessageKey }]
  options: OptionDef[]
  /** Liefert das Ergebnis oder wirft (Fehlertext = error) */
  run: (input: string, mode: string, o: Params) => string
  error: MessageKey
  /** Werkbank-Verfahren je Modus */
  op: (mode: string) => string
  hint?: ReactNode
  /** Bereich über dem Titel (Standard: Umrechner) */
  eyebrow?: MessageKey
  /** Erklärung unter dem Titel */
  info?: InfoId
  /** Zusätzliches Textfeld (z. B. Schlüsselwort), Wert unter diesem Schlüssel in den Optionen */
  textOption?: { key: string; label: MessageKey; placeholder?: string }
}

/** Gemeinsame Seite für einfache Text-Umrechner (Base64, URL, Zeichencodes) */
export function ConverterPage({ c }: { c: ConverterConfig }) {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState(c.modes.some((m) => m.value === q.get('mode')) ? q.get('mode')! : c.modes[0].value)
  const [input, setInput] = useState(q.get('input') ?? '')
  const [opts, setOpts] = useState<Params>(() => ({
    ...Object.fromEntries(c.options.map((o) => [o.key, o.options.some((x) => x.value === q.get(o.key)) ? q.get(o.key)! : o.options[0].value])),
    ...(c.textOption ? { [c.textOption.key]: q.get(c.textOption.key) ?? '' } : {}),
  }))
  const text = useDeferredValue(input)
  const result = useMemo(() => {
    if (!text) return { output: '', error: false }
    try {
      return { output: c.run(text, mode, opts), error: false }
    } catch {
      return { output: '', error: true }
    }
  }, [c, text, mode, opts])

  useHistoryRecorder({ tool: c.tool, mode, input: text, output: result.output, params: { input: text, mode, ...opts } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t(c.eyebrow ?? 'nav.convert')} title={t(c.title)} info={c.info} />
      <Segmented label={t('mode.label')} hideLabel value={mode} onChange={setMode} options={c.modes.map((m) => ({ value: m.value, label: t(m.label) }))} />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      {c.textOption && (
        <TextInputCard
          label={t(c.textOption.label)}
          value={opts[c.textOption.key] ?? ''}
          onChange={(v) => setOpts((x) => ({ ...x, [c.textOption!.key]: v }))}
          placeholder={c.textOption.placeholder}
          single
        />
      )}
      {c.options.map((o) => (
        <Segmented
          key={o.key}
          label={t(o.label)}
          value={opts[o.key]}
          onChange={(v) => setOpts((x) => ({ ...x, [o.key]: v }))}
          options={o.options.map((x) => ({ value: x.value, label: t(x.label) }))}
        />
      ))}
      {result.error && (
        <p className="hint hint--error" role="alert">
          {t(c.error)}
        </p>
      )}
      <OutputCard text={result.output} workbench={{ input: text, op: c.op(mode), params: opts }} />
      {c.hint && <p className="hint">{c.hint}</p>}
    </div>
  )
}
