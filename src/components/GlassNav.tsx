import { MoreHorizontal, Search } from 'lucide-react'
import { forwardRef, useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { useT } from '../i18n/useT'
import { href, navigate } from '../lib/router'
import { glassLight } from './glass'
import { MORE_ID, NAV_TABS } from './nav'

interface Props {
  activeId: string
  /** Beim Runterscrollen schrumpft die Leiste (nur Icons) */
  collapsed: boolean
  moreOpen: boolean
  onMore: () => void
  onSearch: () => void
}

/**
 * Schwebende Glas-Leiste: vier Tabs plus «Mehr», daneben ein runder Suchknopf.
 * - Die Linse gleitet zum aktiven Tab (mit kurzem «Dehnen»).
 * - Mit dem Finger über die Leiste wischen: Linse folgt, Loslassen öffnet den Tab darunter.
 * - Der Lichtreflex folgt dem Finger.
 */
export const GlassNav = forwardRef<HTMLButtonElement, Props>(function GlassNav({ activeId, collapsed, moreOpen, onMore, onSearch }, moreRef) {
  const t = useT()
  const barRef = useRef<HTMLElement>(null)
  const lensRef = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ id: number; x0: number; active: boolean } | null>(null)
  const suppressUntil = useRef(0)
  const [dragging, setDragging] = useState(false)
  const [hover, setHover] = useState<string | null>(null)

  const place = useCallback((id: string) => {
    const bar = barRef.current
    const lens = lensRef.current
    const el = bar?.querySelector<HTMLElement>(`[data-tab="${id}"]`)
    if (!lens || !el) return
    lens.style.setProperty('--lens-x', `${el.offsetLeft}px`)
    lens.style.setProperty('--lens-w', `${el.offsetWidth}px`)
  }, [])

  useLayoutEffect(() => {
    if (!dragging) place(activeId)
  }, [activeId, collapsed, dragging, place])

  // Grösse ändert sich (Drehen, Einklappen): Linse nachführen
  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      if (!drag.current?.active) place(activeId)
    })
    ro.observe(bar)
    return () => ro.disconnect()
  }, [activeId, place])

  const tabAt = (clientX: number): string | null => {
    for (const el of barRef.current?.querySelectorAll<HTMLElement>('[data-tab]') ?? []) {
      const r = el.getBoundingClientRect()
      if (clientX >= r.left && clientX <= r.right) return el.dataset.tab ?? null
    }
    return null
  }

  const end = () => {
    drag.current = null
    setDragging(false)
    setHover(null)
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    glassLight(e)
    drag.current = { id: e.pointerId, x0: e.clientX, active: false }
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    glassLight(e)
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (!d.active) {
      if (Math.abs(e.clientX - d.x0) < 8) return
      d.active = true
      setDragging(true)
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    const bar = barRef.current
    const lens = lensRef.current
    if (!bar || !lens) return
    const r = bar.getBoundingClientRect()
    const w = lens.offsetWidth
    const x = Math.min(r.width - w - 5, Math.max(5, e.clientX - r.left - w / 2))
    lens.style.setProperty('--lens-x', `${x}px`)
    setHover(tabAt(e.clientX))
  }

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d?.active) {
      drag.current = null
      return
    }
    suppressUntil.current = performance.now() + 450
    const id = tabAt(e.clientX)
    end()
    if (id === MORE_ID) onMore()
    else {
      const tab = NAV_TABS.find((n) => n.id === id)
      if (tab && tab.id !== activeId) navigate(tab.path)
    }
  }

  return (
    <div className={`glass-nav${collapsed ? ' glass-nav--collapsed' : ''}`}>
      <nav
        ref={barRef}
        className="glass glass-nav__bar"
        aria-label={t('nav.main')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={end}
        onClickCapture={(e) => {
          if (performance.now() < suppressUntil.current) {
            e.preventDefault()
            e.stopPropagation()
          }
        }}
      >
        <span ref={lensRef} className={`glass-nav__lens${dragging ? ' is-dragging' : ''}`} aria-hidden="true">
          <span key={activeId} className="glass-nav__lens-inner" />
        </span>
        {NAV_TABS.map((n) => {
          const Icon = n.icon
          return (
            <a
              key={n.id}
              data-tab={n.id}
              data-hover={hover === n.id || undefined}
              className="glass-nav__tab"
              href={href(n.path)}
              aria-current={activeId === n.id ? 'page' : undefined}
              draggable={false}
            >
              <Icon size={21} strokeWidth={2} aria-hidden="true" />
              <span className="glass-nav__label">{t(n.label)}</span>
            </a>
          )
        })}
        <button
          ref={moreRef}
          type="button"
          data-tab={MORE_ID}
          data-hover={hover === MORE_ID || undefined}
          className="glass-nav__tab"
          aria-expanded={moreOpen}
          aria-controls="more-sheet"
          aria-current={activeId === MORE_ID ? 'page' : undefined}
          onClick={onMore}
        >
          <MoreHorizontal size={21} strokeWidth={2} aria-hidden="true" />
          <span className="glass-nav__label">{t('nav.more')}</span>
        </button>
      </nav>
      <button type="button" className="glass glass-nav__search" aria-label={t('nav.search')} onClick={onSearch} onPointerDown={glassLight} onPointerMove={glassLight}>
        <Search size={23} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </div>
  )
})
