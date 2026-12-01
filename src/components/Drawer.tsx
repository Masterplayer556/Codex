import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'
import { AREAS, TOOLS } from '../tools/registry'
import { useAccount } from '../account/useAccount'
import { LangToggle } from './LangToggle'

interface Props {
  currentPath: string
  onClose: () => void
}

export function Drawer({ currentPath, onClose }: Props) {
  const t = useT()
  const account = useAccount()
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && panelRef.current) {
        // Fokus im Menü halten
        const f = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const link = (path: string, label: string, badge?: string) => (
    <a
      key={path + label}
      className="drawer__item"
      href={href(path)}
      aria-current={currentPath === path ? 'page' : undefined}
      onClick={onClose}
    >
      {label}
      {badge && <span className="drawer__badge">{badge}</span>}
    </a>
  )

  return (
    <>
      <button type="button" className="drawer-overlay" aria-hidden="true" tabIndex={-1} onClick={onClose} />
      <div ref={panelRef} id="drawer" className="drawer" role="dialog" aria-modal="true" aria-label={t('app.name')}>
        <div className="drawer__head">
          <p className="brand brand--menu">{t('app.name')}</p>
          <button ref={closeRef} type="button" className="icon-btn icon-btn--round" aria-label={t('nav.close')} onClick={onClose}>
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <nav className="drawer__nav" aria-label={t('nav.main')}>
          {link('/', t('nav.home'))}
          {AREAS.filter((a) => a.id !== 'workbench').map((area) => (
            <div key={area.id} role="group" aria-labelledby={`grp-${area.id}`}>
              <p id={`grp-${area.id}`} className="label drawer__group">
                {t(area.label)}
              </p>
              {TOOLS.filter((tl) => tl.area === area.id).map((tl) => link(tl.path, t(tl.name)))}
            </div>
          ))}
          <p className="label drawer__group">{t('nav.workbench')}</p>
          {link('/workbench', t('nav.workbench'))}
          {link('/history', t('nav.history'))}
          {link('/settings', t('nav.settings'))}
        </nav>
        <div className="drawer__foot">
          <a className="drawer__status" href={href('/account')} onClick={onClose}>
            {account.status === 'user' ? account.email : t('account.guest')}
          </a>
          <LangToggle />
        </div>
      </div>
    </>
  )
}
