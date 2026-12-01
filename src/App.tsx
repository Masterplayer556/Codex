import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GlassNav } from './components/GlassNav'
import { MoreSheet } from './components/MoreSheet'
import { activeNavId, areaOf } from './components/nav'
import { navigate, parseHash, useHash } from './lib/router'
import { renderRoute } from './routes'

export default function App() {
  const hash = useHash()
  const route = useMemo(() => parseHash(hash), [hash])
  // Das Blatt gehört zur Seite, auf der es geöffnet wurde (Zurück-Taste schliesst es)
  const [menuAt, setMenuAt] = useState<string | null>(null)
  const menuOpen = menuAt === route.path
  // Eingeklappt gilt nur für die Seite, auf der gescrollt wurde
  const [scroll, setScroll] = useState({ path: '', collapsed: false })
  const moreBtn = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const lastY = useRef(0)

  const closeMenu = useCallback(() => {
    setMenuAt(null)
    moreBtn.current?.focus()
  }, [])

  // Bei Seitenwechsel nach oben scrollen
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
    lastY.current = 0
  }, [route.path])

  const onScroll = () => {
    const el = mainRef.current
    if (!el) return
    const y = el.scrollTop
    const dy = y - lastY.current
    if (Math.abs(dy) < 8) return
    lastY.current = y
    const collapsed = dy > 0 && y > 60
    if (collapsed !== (scroll.path === route.path && scroll.collapsed)) setScroll({ path: route.path, collapsed })
  }

  const onSearch = () => {
    if (route.path === '/') document.getElementById('home-search')?.focus()
    else navigate('/', { focus: '1' })
  }

  const area = areaOf(route.segments)
  return (
    <div className="app" data-area={area}>
      <div className="ambient" aria-hidden="true" />
      <main ref={mainRef} className="main" inert={menuOpen} onScroll={onScroll}>
        <Suspense fallback={null}>{renderRoute(route, hash)}</Suspense>
      </main>
      <GlassNav
        ref={moreBtn}
        activeId={activeNavId(route.segments)}
        collapsed={scroll.path === route.path && scroll.collapsed}
        moreOpen={menuOpen}
        onMore={() => setMenuAt(route.path)}
        onSearch={onSearch}
      />
      {menuOpen && <MoreSheet currentPath={route.path} onClose={closeMenu} />}
    </div>
  )
}
