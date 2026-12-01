import { useT } from '../i18n/useT'
import { AREAS, type ToolDef } from '../tools/registry'

export default function ToolPlaceholder({ tool }: { tool: ToolDef }) {
  const t = useT()
  const area = AREAS.find((a) => a.id === tool.area)!
  return (
    <div className="page">
      <div>
        <p className="eyebrow">{t(area.label)}</p>
        <h1 className="page-title">{t(tool.name)}</h1>
      </div>
      <div className="card">
        <p className="card__title">{t('soon.title')}</p>
        <p className="small muted" style={{ margin: 0 }}>
          {t('soon.stage', { n: tool.stage })}
        </p>
      </div>
    </div>
  )
}
