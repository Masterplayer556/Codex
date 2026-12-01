import { Menu } from 'lucide-react'
import { forwardRef } from 'react'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'
import { NAV_BOTTOM, NAV_MAIN, type NavItem } from './nav'

interface Props {
  activeId: string
  onMenu: () => void
  menuOpen: boolean
}

export const Rail = forwardRef<HTMLButtonElement, Props>(function Rail({ activeId, onMenu, menuOpen }, menuRef) {
  const t = useT()
  const item = (n: NavItem) => {
    const Icon = n.icon
    return (
      <a
        key={n.id}
        className="icon-btn"
        href={href(n.path)}
        aria-label={t(n.label)}
        title={t(n.label)}
        aria-current={activeId === n.id ? 'page' : undefined}
      >
        <Icon size={22} strokeWidth={2} aria-hidden="true" />
      </a>
    )
  }
  return (
    <nav className="rail" aria-label={t('nav.main')}>
      <button
        ref={menuRef}
        type="button"
        className="icon-btn icon-btn--strong"
        aria-label={t('nav.menu')}
        aria-expanded={menuOpen}
        aria-controls="drawer"
        onClick={onMenu}
      >
        <Menu size={22} strokeWidth={2} aria-hidden="true" />
      </button>
      <div className="rail__sep" aria-hidden="true" />
      {NAV_MAIN.map(item)}
      <div className="rail__spacer" />
      {NAV_BOTTOM.map(item)}
    </nav>
  )
})
