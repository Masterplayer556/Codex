import { ChevronRight } from 'lucide-react'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'
import { useRecent } from '../tools/recent'
import { AREAS, TOOLS, type AreaId } from '../tools/registry'
import { ToolHeader } from '../components/tool/ToolHeader'
import { SPECIMENS } from '../tools/specimens'

export default function AreaPage({ area }: { area: AreaId }) {
  const t = useT()
  const def = AREAS.find((a) => a.id === area)!
  const recent = useRecent().filter((tl) => tl.area === area).slice(0, 4)
  return (
    <div className="page">
      <ToolHeader eyebrow={t('area.tools')} title={t(def.label)} />
      {recent.length > 0 && (
        <section className="more__section" aria-labelledby="area-recent">
          <h2 id="area-recent" className="eng more__title">
            {t('more.recent')}
          </h2>
          <div className="recent-chips">
            {recent.map((tl) => {
              const Icon = tl.icon
              return (
                <a key={tl.id} className="recent-chip" href={href(tl.path)}>
                  <Icon size={16} aria-hidden="true" />
                  {t(tl.name)}
                </a>
              )
            })}
          </div>
        </section>
      )}
      <ul className="toc">
        {TOOLS.filter((tl) => tl.area === area).map((tl) => {
          const Icon = tl.icon
          const sp = SPECIMENS[tl.id]
          return (
            <li key={tl.id}>
              <a className="toc__row" href={href(tl.path)}>
                <span className="tool-icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.9} />
                </span>
                <span className="toc__text">
                  <span className="toc__name">{t(tl.name)}</span>
                  {sp && (
                    <span className="toc__specimen" aria-hidden="true">
                      <span>{sp.in} → </span>
                      {sp.out}
                    </span>
                  )}
                </span>
                <ChevronRight size={18} aria-hidden="true" className="list-link__chev" />
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
