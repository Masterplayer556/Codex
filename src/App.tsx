import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { GlassNav } from './components/GlassNav'
import { activeNavId, areaOf } from './components/nav'
import { navigate, parseHash, useHash } from './lib/router'
import { pushRecent } from './tools/recent'
import { findTool } from './tools/registry'
import { renderRoute } from './routes'

export default function App() {
  const hash = useHash()
  const route = useMemo(() => parseHash(hash), [hash])
  // Eingeklappt gilt nur für die Seite, auf der gescrollt wurde
  const [scroll, setScroll] = useState({ path: '', collapsed: false })
  const mainRef = useRef<HTMLElement>(null)
  const lastY = useRef(0)

  // Bei Seitenwechsel nach oben scrollen
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
    lastY.current = 0
    // «Zuletzt benutzt» merken
    const [first, second] = route.segments
    const tool = first === 'workbench' ? findTool('workbench', 'workbench') : first && second ? findTool(first, second) : undefined
    if (tool) pushRecent(tool.id)
  }, [route.path, route.segments])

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
      <main ref={mainRef} className="main" onScroll={onScroll}>
        <Suspense fallback={null}>{renderRoute(route, hash)}</Suspense>
      </main>
      <GlassNav
        activeId={activeNavId(route.segments)}
        collapsed={scroll.path === route.path && scroll.collapsed}
        onSearch={onSearch}
      />
    </div>
  )
}
