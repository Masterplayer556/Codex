import { Copy } from 'lucide-react'
import { useState } from 'react'
import { bitLength, formatInBase, parseInBase, withPrefix, type Base } from '../../converters/numbers'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'
import { useCopy } from '../../lib/useCopy'
import { useHistoryRecorder } from '../../history/useHistory'
import { openInWorkbench } from '../../workbench/useWorkbenchLink'

const ROWS: { base: Base; short: string; name: MessageKey; inputMode: 'numeric' | 'text' }[] = [
  { base: 10, short: 'DEC', name: 'numbers.dec', inputMode: 'numeric' },
  { base: 16, short: 'HEX', name: 'numbers.hex', inputMode: 'text' },
  { base: 2, short: 'BIN', name: 'numbers.bin', inputMode: 'numeric' },
  { base: 8, short: 'OCT', name: 'numbers.oct', inputMode: 'numeric' },
]

export default function NumbersPage() {
  const t = useT()
  const q = useToolQuery()
  const qBase = Number(q.get('base')) as Base
  const startBase: Base = [2, 8, 10, 16].includes(qBase) ? qBase : 10
  const [source, setSource] = useState<{ base: Base; raw: string }>({ base: startBase, raw: q.get('input') ?? '' })
  const value = parseInBase(source.raw, source.base)
  const invalid = source.raw.trim() !== '' && value === null
  const [copyState, copy] = useCopy()

  useHistoryRecorder({
    tool: 'numbers',
    mode: 'convert',
    input: source.raw,
    output: value !== null ? [10, 16, 2].filter((b) => b !== source.base).map((b) => withPrefix(value, b as Base)).join(' = ') : '',
    params: { input: source.raw, base: String(source.base) },
  })
  const [copied, setCopied] = useState<Base | null>(null)

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.numbers')} />
      {ROWS.map((r) => {
        const active = source.base === r.base
        const shown = active ? source.raw : value !== null ? formatInBase(value, r.base) : ''
        const id = `num-${r.base}`
        return (
          <div key={r.base} className={`card input-card${active && invalid ? ' input-card--error' : ''}`}>
            <div className="num-row__head">
              <label htmlFor={id} className="label">
                {r.short} · {t(r.name)}
              </label>
              <button
                type="button"
                className="icon-btn icon-btn--small"
                aria-label={t('numbers.copy', { base: t(r.name) })}
                disabled={value === null}
                onClick={() => {
                  if (value === null) return
                  copy(withPrefix(value, r.base))
                  setCopied(r.base)
                }}
              >
                {copyState === 'copied' && copied === r.base ? <span className="copied">✓</span> : <Copy size={18} aria-hidden="true" />}
              </button>
            </div>
            <input
              id={id}
              className="input-card__field"
              value={shown}
              inputMode={r.inputMode}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={active && invalid}
              onChange={(e) => setSource({ base: r.base, raw: e.target.value })}
              onFocus={() => {
                // Beim Wechsel ins Feld den formatierten Wert übernehmen
                if (!active && value !== null) setSource({ base: r.base, raw: formatInBase(value, r.base) })
              }}
            />
            {active && invalid && <p className="hint hint--error">{t('numbers.invalid', { base: t(r.name) })}</p>}
          </div>
        )
      })}
      <button
        type="button"
        className="btn btn--secondary"
        disabled={value === null}
        onClick={() => openInWorkbench(source.raw, 'numbers-convert', { from: String(source.base), to: source.base === 16 ? '10' : '16' })}
      >
        {t('io.toWorkbench')}
      </button>
      <p className="hint">
        {value !== null ? `${t('numbers.bits', { n: bitLength(value) })} · ` : ''}
        {t('numbers.hint')}
      </p>
    </div>
  )
}
