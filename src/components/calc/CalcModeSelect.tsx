import { ChevronDown } from 'lucide-react'
import { useT } from '../../i18n/useT'
import { navigate } from '../../lib/router'

export type CalcMode = 'scientific' | 'programmer' | 'graph' | 'advanced'

/** Kopf aller Rechner-Modi: Auswahlmenü statt vier enger Segmente */
export function CalcModeSelect({ value }: { value: CalcMode }) {
  const t = useT()
  return (
    <div className="calc-head">
      <h1 className="sr-only">{t('calc.title')}</h1>
      <label htmlFor="calc-mode" className="sr-only">
        {t('calc.mode')}
      </label>
      <div className="mode-select">
        <select id="calc-mode" value={value} onChange={(e) => navigate(`/calc/${e.target.value}`)}>
          <option value="scientific">{t('tool.scientific')}</option>
          <option value="programmer">{t('tool.programmer')}</option>
          <option value="graph">{t('tool.graph')}</option>
          <option value="advanced">{t('tool.advanced')}</option>
        </select>
        <ChevronDown size={20} aria-hidden="true" />
      </div>
    </div>
  )
}
