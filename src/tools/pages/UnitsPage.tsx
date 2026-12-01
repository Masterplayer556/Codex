import { ArrowUpDown } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { formatNumber } from '../../calc/format'
import { CATEGORIES, UNITS, convertUnit, findCategory, type Category } from '../../converters/units'
import { OutputCard } from '../../components/tool/OutputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'
import { parseDecimal } from '../../workbench/ops'

const DEFAULTS: Record<Category, [string, string]> = {
  length: ['km', 'mi'],
  mass: ['kg', 'lb'],
  temperature: ['°C', '°F'],
  area: ['m²', 'ft²'],
  volume: ['l', 'gal'],
  speed: ['km/h', 'm/s'],
  data: ['MB', 'MiB'],
  time: ['h', 'min'],
}

export default function UnitsPage() {
  const t = useT()
  const q = useToolQuery()
  const qFrom = q.get('from') ?? ''
  const startCat = findCategory(qFrom) ?? 'length'
  const [cat, setCat] = useState<Category>(startCat)
  const [from, setFrom] = useState(findCategory(qFrom) ? qFrom : DEFAULTS[startCat][0])
  const [to, setTo] = useState(findCategory(q.get('to') ?? '') === startCat ? q.get('to')! : DEFAULTS[startCat][1])
  const [value, setValue] = useState(q.get('input') ?? '1')
  const v = useDeferredValue(value)

  const parsed = useMemo(() => {
    try {
      return parseDecimal(v)
    } catch {
      return null
    }
  }, [v])
  const result = parsed === null ? '' : formatNumber(convertUnit(parsed, from, to))
  useHistoryRecorder({ tool: 'units', mode: cat, input: `${v} ${from}`, output: result ? `${result} ${to}` : '', params: { input: v, from, to } })

  const select = (id: string, label: MessageKey, val: string, onChange: (x: string) => void) => (
    <div className="field">
      <label htmlFor={id} className="label">
        {t(label)}
      </label>
      <select id={id} className="select" value={val} onChange={(e) => onChange(e.target.value)}>
        {UNITS[cat].map((u) => (
          <option key={u.id} value={u.id}>
            {u.id}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.units')} />
      <div className="field">
        <label htmlFor="u-cat" className="label">
          {t('units.category')}
        </label>
        <select
          id="u-cat"
          className="select"
          value={cat}
          onChange={(e) => {
            const c = e.target.value as Category
            setCat(c)
            setFrom(DEFAULTS[c][0])
            setTo(DEFAULTS[c][1])
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`units.cat.${c}` as MessageKey)}
            </option>
          ))}
        </select>
      </div>
      <div className="card input-card">
        <label htmlFor="u-val" className="label">
          {t('units.value')}
        </label>
        <input id="u-val" className="input-card__field" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <div className="units-row">
        {select('u-from', 'units.from', from, setFrom)}
        <button
          type="button"
          className="icon-btn units-swap"
          aria-label={t('units.swap')}
          onClick={() => {
            setFrom(to)
            setTo(from)
          }}
        >
          <ArrowUpDown size={20} aria-hidden="true" />
        </button>
        {select('u-to', 'units.to', to, setTo)}
      </div>
      {parsed === null && v.trim() !== '' && (
        <p className="hint hint--error" role="alert">
          {t('err.number')}
        </p>
      )}
      <OutputCard text={result ? `${result} ${to}` : ''} workbench={{ input: v, op: 'units-convert', params: { from, to } }} />
      {parsed !== null && (
        <section className="stack" aria-labelledby="u-all">
          <h2 id="u-all" className="label">
            {t('units.all')}
          </h2>
          <ul className="units-all">
            {UNITS[cat]
              .filter((u) => u.id !== from)
              .map((u) => (
                <li key={u.id}>
                  <span className="mono">{formatNumber(convertUnit(parsed, from, u.id))}</span> <span className="muted">{u.id}</span>
                </li>
              ))}
          </ul>
        </section>
      )}
      <p className="hint">{t('units.hint')}</p>
    </div>
  )
}
