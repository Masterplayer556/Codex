import { ChevronRight } from 'lucide-react'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'
import { AREAS, TOOLS, type AreaId } from '../tools/registry'
import { ToolHeader } from '../components/tool/ToolHeader'

export default function AreaPage({ area }: { area: AreaId }) {
  const t = useT()
  const def = AREAS.find((a) => a.id === area)!
  return (
    <div className="page">
      <ToolHeader eyebrow={t('area.tools')} title={t(def.label)} />
      <ul className="link-list">
        {TOOLS.filter((tl) => tl.area === area).map((tl, i) => (
          <li key={tl.id}>
            <a className="list-link plate" href={href(tl.path)}>
              <span className="list-link__no mono" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="list-link__name">{t(tl.name)}</span>
              <ChevronRight size={18} aria-hidden="true" className="list-link__chev" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
