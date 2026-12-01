import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Drawer } from './components/Drawer'
import { activeNavId } from './components/nav'
import { Rail } from './components/Rail'
import { parseHash, useHash } from './lib/router'
import { renderRoute } from './routes'

export default function App() {
  const hash = useHash()
  const route = useMemo(() => parseHash(hash), [hash])
  const [menuOpen, setMenuOpen] = useState(false)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLElement>(null)

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    menuBtn.current?.focus()
  }, [])

  // Bei Seitenwechsel nach oben scrollen
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
  }, [route.path])

  return (
    <div className="app">
      <Rail ref={menuBtn} activeId={activeNavId(route.segments)} menuOpen={menuOpen} onMenu={() => setMenuOpen(true)} />
      <main ref={mainRef} className="main" inert={menuOpen}>
        <Suspense fallback={null}>{renderRoute(route, hash)}</Suspense>
      </main>
      {menuOpen && <Drawer currentPath={route.path} onClose={closeMenu} />}
    </div>
  )
}
