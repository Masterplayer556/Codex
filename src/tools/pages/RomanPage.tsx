import { useState } from 'react'
import { fromRoman, ROMAN_MAX, toRoman } from '../../converters/roman'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'
import { openInWorkbench } from '../../workbench/useWorkbenchLink'

type Side = 'number' | 'roman'

export default function RomanPage() {
  const t = useT()
  const q = useToolQuery()
  const initial = q.get('input') ?? ''
  const [src, setSrc] = useState<{ side: Side; raw: string }>({ side: /^\d*$/.test(initial.trim()) ? 'number' : 'roman', raw: initial })

  let number = ''
  let roman = ''
  let error: 'err.roman' | 'err.romanRange' | 'err.number' | null = null
  const raw = src.raw.trim()
  if (raw) {
    if (src.side === 'number') {
      const n = Number(raw.replace(/'/g, ''))
      if (!/^\d+$/.test(raw.replace(/'/g, ''))) error = 'err.number'
      else if (n < 1 || n > ROMAN_MAX) error = 'err.romanRange'
      else roman = toRoman(n)
    } else {
      try {
        number = String(fromRoman(raw))
      } catch {
        error = 'err.roman'
      }
    }
  }

  const out = src.side === 'number' ? roman : number
  useHistoryRecorder({ tool: 'roman', mode: src.side === 'number' ? 'encode' : 'decode', input: raw, output: out, params: { input: raw } })

  const field = (side: Side, label: string, value: string, inputMode: 'numeric' | 'text') => (
    <div className={`card input-card${src.side === side && error ? ' input-card--error' : ''}`}>
      <label htmlFor={`roman-${side}`} className="label">
        {label}
      </label>
      <input
        id={`roman-${side}`}
        className="input-card__field"
        inputMode={inputMode}
        autoCapitalize="characters"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        value={src.side === side ? src.raw : value}
        onChange={(e) => setSrc({ side, raw: e.target.value })}
        onFocus={() => src.side !== side && value && setSrc({ side, raw: value })}
      />
    </div>
  )

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.roman')} />
      {field('number', t('roman.number'), number, 'numeric')}
      {field('roman', t('roman.roman'), roman, 'text')}
      {error && (
        <p className="hint hint--error" role="alert">
          {t(error)}
        </p>
      )}
      <button
        type="button"
        className="btn btn--secondary"
        disabled={!out}
        onClick={() => openInWorkbench(raw, src.side === 'number' ? 'roman-encode' : 'roman-decode')}
      >
        {t('io.toWorkbench')}
      </button>
    </div>
  )
}
