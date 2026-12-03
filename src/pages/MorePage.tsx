import { ChevronRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAccount } from '../account/useAccount'
import { LangToggle } from '../components/LangToggle'
import { NAV_MORE } from '../components/nav'
import { ToolHeader } from '../components/tool/ToolHeader'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'
import { useRecent } from '../tools/recent'
import { AREAS, TOOLS, type ToolDef } from '../tools/registry'
import { normalize } from '../tools/search'

function ToolTile({ tool, label }: { tool: ToolDef; label: string }) {
  const Icon = tool.icon
  return (
    <a className="tool-tile" data-area={tool.area} href={href(tool.path)}>
      <span className="tool-tile__icon" aria-hidden="true">
        <Icon size={22} strokeWidth={1.9} />
      </span>
      <span className="tool-tile__name">{label}</span>
    </a>
  )
}

/** «Mehr» als eigener Tab: Schnellzugriffe, zuletzt benutzt, alle Tools mit Filter, Konto und Sprache. */
export default function MorePage() {
  const t = useT()
  const account = useAccount()
  const recent = useRecent()
  const [q, setQ] = useState('')

  const filtered = useMemo(() => {
    const n = normalize(q)
    if (!n) return TOOLS
    return TOOLS.filter((tl) => normalize(t(tl.name)).includes(n) || tl.keywords.some((k) => normalize(k).includes(n)))
  }, [q, t])

  return (
    <div className="page more">
      <ToolHeader eyebrow={t('app.name')} title={t('nav.more')} />

      <nav className="more__quick" aria-label={t('more.quick')}>
        {NAV_MORE.map((n) => {
          const Icon = n.icon
          return (
            <a key={n.id} className="more__tile" data-area={n.id === 'workbench' || n.id === 'history' ? n.id : undefined} href={href(n.path)}>
              <Icon size={22} strokeWidth={2} aria-hidden="true" />
              <span>{t(n.label)}</span>
            </a>
          )
        })}
      </nav>

      {recent.length > 0 && !q && (
        <section className="more__section" aria-labelledby="more-recent">
          <h2 id="more-recent" className="eng more__title">
            {t('more.recent')}
          </h2>
          <div className="recent-chips">
            {recent.map((tl) => {
              const Icon = tl.icon
              return (
                <a key={tl.id} className="recent-chip" data-area={tl.area} href={href(tl.path)}>
                  <Icon size={16} aria-hidden="true" />
                  {t(tl.name)}
                </a>
              )
            })}
          </div>
        </section>
      )}

      <div className="more__filter">
        <Search size={18} aria-hidden="true" className="more__filter-icon" />
        <input className="text-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('more.filter')} aria-label={t('more.filter')} />
      </div>

      {AREAS.map((area) => {
        const tools = filtered.filter((tl) => tl.area === area.id)
        if (!tools.length) return null
        return (
          <section key={area.id} className="more__section" data-area={area.id} aria-labelledby={`more-${area.id}`}>
            <h2 id={`more-${area.id}`} className="eng more__title">
              <span className="led" aria-hidden="true" />
              {t(area.label)}
              <span className="more__count mono">{tools.length}</span>
            </h2>
            <div className="tool-grid">
              {tools.map((tl) => (
                <ToolTile key={tl.id} tool={tl} label={t(tl.name)} />
              ))}
            </div>
          </section>
        )
      })}
      {filtered.length === 0 && <p className="muted more__none">{t('more.none')}</p>}

      <section className="more__section plate more__foot" aria-label={t('nav.account')}>
        <a className="list-link more__account" href={href('/account')}>
          <span className="list-link__name">{account.status === 'user' ? account.email : t('account.guest')}</span>
          <ChevronRight size={18} aria-hidden="true" className="list-link__chev" />
        </a>
        <div className="more__lang">
          <span className="muted">{t('more.language')}</span>
          <LangToggle />
        </div>
      </section>
    </div>
  )
}
