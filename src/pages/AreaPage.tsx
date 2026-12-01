import { ChevronRight } from 'lucide-react'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'
import { AREAS, TOOLS, type AreaId } from '../tools/registry'

export default function AreaPage({ area }: { area: AreaId }) {
  const t = useT()
  const def = AREAS.find((a) => a.id === area)!
  return (
    <div className="page">
      <h1 className="page-title">{t(def.label)}</h1>
      <p className="label">{t('area.tools')}</p>
      <ul className="link-list">
        {TOOLS.filter((tl) => tl.area === area).map((tl) => (
          <li key={tl.id}>
            <a className="list-link" href={href(tl.path)}>
              {t(tl.name)}
              <ChevronRight size={18} aria-hidden="true" className="muted" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
