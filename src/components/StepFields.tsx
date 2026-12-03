import type { MessageKey } from '../i18n/de'
import { useT } from '../i18n/useT'
import type { FieldDef, Params } from '../workbench/ops'

/** Einstellungen eines Werkbank-Schritts */
export function StepFields({ fields, values, onChange, idPrefix }: { fields: FieldDef[]; values: Params; onChange: (p: Params) => void; idPrefix: string }) {
  const t = useT()
  if (!fields.length) return null
  const label = (l: string) => (l.includes('.') ? t(l as MessageKey) : l)
  return (
    <div className="step-fields">
      {fields.map((f) => {
        const id = `${idPrefix}-${f.key}`
        const v = values[f.key] ?? ''
        return (
          <div key={f.key} className="field">
            <label htmlFor={id} className="label">
              {t(f.label)}
            </label>
            {f.type === 'select' ? (
              <select id={id} className="select" value={v} onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {label(o.label)}
                  </option>
                ))}
              </select>
            ) : f.type === 'number' ? (
              <input
                id={id}
                className="text-input"
                type="number"
                inputMode="numeric"
                min={f.min}
                max={f.max}
                value={v}
                onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}
              />
            ) : (
              <input
                id={id}
                className="text-input"
                value={v}
                placeholder={f.example ? t('common.eg', { x: f.example }) : f.placeholder}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
