import { X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { useAccount } from '../account/useAccount'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'
import { AREAS, TOOLS } from '../tools/registry'
import { glassLight } from './glass'
import { LangToggle } from './LangToggle'
import { Logo } from './Logo'
import { NAV_MORE } from './nav'

interface Props {
  currentPath: string
  onClose: () => void
}

/** «Mehr» als Glas-Blatt von unten: Schnellzugriffe, alle Tools nach Bereich, Konto und Sprache. Nach unten ziehen schliesst. */
export function MoreSheet({ currentPath, onClose }: Props) {
  const t = useT()
  const account = useAccount()
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; y0: number } | null>(null)
  const [dy, setDy] = useState(0)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && panelRef.current) {
        // Fokus im Blatt halten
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

  const grip = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      drag.current = { id: e.pointerId, y0: e.clientY }
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (drag.current?.id === e.pointerId) setDy(Math.max(0, e.clientY - drag.current.y0))
    },
    onPointerUp: () => {
      drag.current = null
      if (dy > 90) onClose()
      else setDy(0)
    },
    onPointerCancel: () => {
      drag.current = null
      setDy(0)
    },
  }

  const link = (path: string, label: string) => (
    <a key={path + label} className="sheet__link" href={href(path)} aria-current={currentPath === path ? 'page' : undefined} onClick={onClose}>
      {label}
    </a>
  )

  return (
    <>
      <button type="button" className="sheet-overlay" aria-hidden="true" tabIndex={-1} onClick={onClose} />
      <div
        ref={panelRef}
        id="more-sheet"
        className={`glass sheet${dy ? ' sheet--dragging' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.sheet')}
        style={{ '--drag': `${dy}px` } as CSSProperties}
        onPointerMove={glassLight}
      >
        <div className="sheet__grip" aria-hidden="true" {...grip}>
          <span />
        </div>
        <div className="sheet__head" {...grip}>
          <p className="brand brand--menu">
            <Logo size={30} />
            {t('app.name')}
          </p>
          <button ref={closeRef} type="button" className="icon-btn icon-btn--round" aria-label={t('nav.close')} onClick={onClose}>
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <nav className="sheet__body" aria-label={t('nav.allTools')}>
          <div className="sheet__quick">
            {NAV_MORE.map((n) => {
              const Icon = n.icon
              return (
                <a
                  key={n.id}
                  className="sheet__tile"
                  data-area={n.id === 'workbench' || n.id === 'history' ? n.id : undefined}
                  href={href(n.path)}
                  aria-current={currentPath === n.path ? 'page' : undefined}
                  onClick={onClose}
                >
                  <Icon size={22} strokeWidth={2} aria-hidden="true" />
                  <span>{t(n.label)}</span>
                </a>
              )
            })}
          </div>
          {AREAS.filter((a) => a.id !== 'workbench').map((area) => (
            <div key={area.id} className="sheet__group" data-area={area.id} role="group" aria-labelledby={`grp-${area.id}`}>
              <p id={`grp-${area.id}`} className="eng sheet__group-title">
                <span className="led" aria-hidden="true" />
                {t(area.label)}
              </p>
              <div className="sheet__links">{TOOLS.filter((tl) => tl.area === area.id).map((tl) => link(tl.path, t(tl.name)))}</div>
            </div>
          ))}
        </nav>
        <div className="sheet__foot">
          <a className="sheet__status" href={href('/account')} onClick={onClose}>
            {account.status === 'user' ? account.email : t('account.guest')}
          </a>
          <LangToggle />
        </div>
      </div>
    </>
  )
}
