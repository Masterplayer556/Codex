import { useMemo, useState, type CSSProperties } from 'react'
import { contrast, formatColor, parseColor, type ColorFormat } from '../../converters/colors'
import { Segmented } from '../../components/Segmented'
import { CopyRows } from '../../components/tool/CopyRows'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

const FORMATS: ColorFormat[] = ['hex', 'rgb', 'hsl', 'hsv', 'cmyk', 'name']

export default function ColorPage() {
  const t = useT()
  const q = useToolQuery()
  const [input, setInput] = useState(q.get('input') ?? '#39E6A1')
  const [format, setFormat] = useState<ColorFormat>(['hex', 'rgb', 'hsl', 'hsv', 'cmyk'].includes(q.get('format') ?? '') ? (q.get('format') as ColorFormat) : 'rgb')
  const color = useMemo(() => parseColor(input), [input])
  const hex = color ? formatColor({ ...color, a: 1 }, 'hex') : '#000000'
  const output = color ? formatColor(color, format) : ''
  const c = color ? contrast(color) : null
  const label = (f: ColorFormat) => (f === 'name' ? t('color.name') : f.toUpperCase())

  useHistoryRecorder({ tool: 'color', mode: format, input, output, params: { input, format } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.color')} />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder="#39E6A1 · rgb(57, 230, 161) · hsl(156, 78%, 56%)" single />
      <label className="chip color-pick">
        <input type="color" value={hex.toLowerCase()} onChange={(e) => setInput(e.target.value.toUpperCase())} aria-label={t('color.pick')} />
        {t('color.pick')}
      </label>
      {!color && input.trim() && (
        <p className="hint hint--error" role="alert">
          {t('err.color')}
        </p>
      )}
      {color && (
        <figure className="display color-swatch" aria-label={`${t('color.preview')}: ${formatColor(color, 'hex')}`}>
          <figcaption className="dtag">{t('color.preview')}</figcaption>
          <div className="color-swatch__tile" style={{ '--c': formatColor(color, 'rgb') } as CSSProperties}>
            <span style={{ color: '#fff' }}>Aa {c!.white} : 1</span>
            <span style={{ color: '#000' }}>Aa {c!.black} : 1</span>
          </div>
          <p className="dtag">{t('color.contrastHint')}</p>
        </figure>
      )}
      {/* Name steht unten in der Liste; im Umschalter wäre es zu eng */}
      <Segmented label={t('color.format')} value={format} onChange={setFormat} options={FORMATS.filter((f) => f !== 'name').map((f) => ({ value: f, label: label(f) }))} />
      <OutputCard text={output} workbench={{ input, op: 'color-convert', params: { format } }} />
      {color && <CopyRows title={t('color.all')} rows={FORMATS.map((f) => ({ label: label(f), value: formatColor(color, f) }))} />}
    </div>
  )
}
