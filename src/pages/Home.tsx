import { ArrowLeftRight, Calculator, Layers, Lock, Search, User } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { DetectionCard } from '../components/DetectionCard'
import { HistoryItem } from '../components/HistoryItem'
import { Logo } from '../components/Logo'
import { useToolQuery } from '../components/tool/useToolQuery'
import type { DetectResult } from '../detect/detect'
import { saveEntry, useHistory, useHistoryEnabled } from '../history/useHistory'
import { useT } from '../i18n/useT'
import { href, navigate } from '../lib/router'
import { searchTools } from '../tools/search'
import { compute } from '../workers/client'

const TILES = [
  { area: 'decoder', path: '/decoder', label: 'nav.decoder', sub: 'home.sub.decoder', icon: Lock },
  { area: 'convert', path: '/convert', label: 'nav.convert', sub: 'home.sub.convert', icon: ArrowLeftRight },
  { area: 'calc', path: '/calc', label: 'nav.calc', sub: 'home.sub.calc', icon: Calculator },
  { area: 'workbench', path: '/workbench', label: 'nav.workbench', sub: 'home.sub.workbench', icon: Layers },
] as const

/** Tabula recta (Vigenère-Tafel) als zartes Wasserzeichen hinter dem Titel */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const RECTA = Array.from({ length: 10 }, (_, i) => ABC.slice(i) + ABC.slice(0, i)).join('\n')

const subscribeOnline = (cb: () => void) => {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}
const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)

export default function Home() {
  const t = useT()
  const q = useToolQuery()
  const [query, setQuery] = useState(q.get('q') ?? '')
  // Aus dem Verlauf geöffnet (?q=…&run=1): Erkennung startet sofort
  const autoRun = q.get('run') === '1' ? q.get('q') : null
  const [state, setState] = useState<{ status: 'idle' | 'running' | 'error' } | { status: 'done'; result: DetectResult }>(() =>
    autoRun ? { status: 'running' } : { status: 'idle' },
  )
  const deferred = useDeferredValue(query)
  const tools = useMemo(() => searchTools(deferred, t), [deferred, t])
  const history = useHistory()
  const historyOn = useHistoryEnabled()
  const online = useOnline()
  const run = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const wantFocus = q.get('focus') === '1'

  // Vom Suchknopf der Glas-Leiste geöffnet: Feld direkt bereit
  useEffect(() => {
    if (wantFocus) inputRef.current?.focus()
  }, [wantFocus])

  const runDetection = useCallback(
    async (input: string, save: boolean) => {
      const id = ++run.current
      setState({ status: 'running' })
      let result: Awaited<ReturnType<typeof compute<'detect'>>>
      try {
        result = await compute('detect', input, 8)
      } catch {
        // Worker abgestürzt o. Ä.: nicht ewig «Erkenne …» zeigen
        if (id === run.current) setState({ status: 'error' })
        return
      }
      if (id !== run.current) return
      setState({ status: 'done', result })
      const best = result.candidates[0]
      if (save && best) void saveEntry({ tool: 'detect', mode: 'detect', input, output: best.output, params: { q: input } })
    },
    [],
  )

  useEffect(() => {
    if (!autoRun) return
    const id = ++run.current
    void compute('detect', autoRun, 8).then(
      (result) => {
        if (id === run.current) setState({ status: 'done', result })
      },
      () => id === run.current && setState({ status: 'error' }),
    )
  }, [autoRun])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const input = query.trim()
    if (!input) return
    const exact = searchTools(input, t)
    if (exact.length === 1) {
      navigate(exact[0].path)
      return
    }
    void runDetection(input, historyOn)
  }

  return (
    <div className="home">
      <header className="home__top">
        <span className={`status-chip${online ? '' : ' status-chip--off'}`} role="status">
          <span className="led" aria-hidden="true" />
          {t(online ? 'home.online' : 'home.offline')}
        </span>
        <a className="keycap-btn" href={href('/account')} aria-label={t('nav.account')}>
          <User size={20} strokeWidth={2} aria-hidden="true" />
        </a>
      </header>

      <section className="title-page">
        <pre className="title-page__recta" aria-hidden="true">
          {RECTA}
        </pre>
        <Logo size={68} className="title-page__mark" />
        <h1 className="brand brand--home">{t('app.name')}</h1>
        <p className="title-page__tagline">{t('home.tagline')}</p>
      </section>

      <section className="home__hero">
        <form className="search" role="search" onSubmit={onSubmit}>
          <label htmlFor="home-search" className="sr-only">
            {t('home.search')}
          </label>
          <input
            id="home-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            ref={inputRef}
            placeholder={t('home.placeholder')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              run.current++
              setState({ status: 'idle' })
            }}
          />
          <button type="submit" className="search__btn" aria-label={t('home.searchButton')}>
            <Search size={20} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </form>
        {!query && <p className="home__hint">{t('home.hint')}</p>}

        <div className="home__results" aria-live="polite">
          {tools.length > 0 && state.status === 'idle' && (
            <>
              <p className="eng">{t('home.toolsFound')}</p>
              <div className="chips">
                {tools.map((tool) => (
                  <a key={tool.id} className="chip" data-area={tool.area} href={href(tool.path)}>
                    <span className="led" aria-hidden="true" />
                    {t(tool.name)}
                  </a>
                ))}
              </div>
            </>
          )}
          {state.status === 'running' && <p className="hint scanning">{t('detect.running')}</p>}
          {state.status === 'error' && <p className="notice">{t('detect.error')}</p>}
          {state.status === 'done' &&
            (state.result.candidates.length ? (
              <DetectionCard result={state.result} />
            ) : (
              <p className="empty">{t('detect.nothing')}</p>
            ))}
        </div>
      </section>

      <nav className="tiles" aria-label={t('home.areas')}>
        {TILES.map((tile) => {
          const Icon = tile.icon
          return (
            <a key={tile.area} className="tile plate" data-area={tile.area} href={href(tile.path)}>
              <span className="tile__icon">
                <Icon size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="tile__text">
                <span className="tile__title">{t(tile.label)}</span>
                <span className="tile__sub">{t(tile.sub)}</span>
              </span>
            </a>
          )
        })}
      </nav>

      <section className="home__history" data-area="history" aria-labelledby="home-history">
        <div className="section-head">
          <h2 id="home-history" className="eng">
            {t('home.history')}
          </h2>
          <a href={href('/history')}>{t('home.all')}</a>
        </div>
        {history.length > 0 ? (
          <ul className="history-list log">
            {history.slice(0, 5).map((e) => (
              <HistoryItem key={e.id} entry={e} />
            ))}
          </ul>
        ) : historyOn ? (
          <p className="empty">{t('home.historyEmpty')}</p>
        ) : (
          <p className="empty">
            {t('history.off')} <a href={href('/settings')}>{t('history.turnOn')}</a>
          </p>
        )}
      </section>
    </div>
  )
}
