import { Search } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { DetectionCard } from '../components/DetectionCard'
import { HistoryItem } from '../components/HistoryItem'
import { useToolQuery } from '../components/tool/useToolQuery'
import type { DetectResult } from '../detect/detect'
import { saveEntry, useHistory, useHistoryEnabled } from '../history/useHistory'
import { useT } from '../i18n/useT'
import { href, navigate } from '../lib/router'
import { searchTools } from '../tools/search'
import { compute } from '../workers/client'

export default function Home() {
  const t = useT()
  const q = useToolQuery()
  const [query, setQuery] = useState(q.get('q') ?? '')
  // Aus dem Verlauf geöffnet (?q=…&run=1): Erkennung startet sofort
  const autoRun = q.get('run') === '1' ? q.get('q') : null
  const [state, setState] = useState<{ status: 'idle' | 'running' } | { status: 'done'; result: DetectResult }>(() =>
    autoRun ? { status: 'running' } : { status: 'idle' },
  )
  const deferred = useDeferredValue(query)
  const tools = useMemo(() => searchTools(deferred, t), [deferred, t])
  const history = useHistory()
  const historyOn = useHistoryEnabled()
  const run = useRef(0)

  const runDetection = useCallback(
    async (input: string, save: boolean) => {
      const id = ++run.current
      setState({ status: 'running' })
      const result = await compute('detect', input, 8)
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
    void compute('detect', autoRun, 8).then((result) => {
      if (id === run.current) setState({ status: 'done', result })
    })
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
      <section className="home__hero">
        <h1 className="brand brand--home">{t('app.name')}</h1>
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
              <p className="label">{t('home.toolsFound')}</p>
              <div className="chips">
                {tools.map((tool) => (
                  <a key={tool.id} className="chip" href={href(tool.path)}>
                    {t(tool.name)}
                  </a>
                ))}
              </div>
            </>
          )}
          {state.status === 'running' && <p className="hint">{t('detect.running')}</p>}
          {state.status === 'done' &&
            (state.result.candidates.length ? (
              <DetectionCard result={state.result} />
            ) : (
              <p className="empty">{t('detect.nothing')}</p>
            ))}
        </div>
      </section>

      <section className="home__history" aria-labelledby="home-history">
        <div className="section-head">
          <h2 id="home-history" className="label">
            {t('home.history')}
          </h2>
          <a href={href('/history')}>{t('home.all')}</a>
        </div>
        {history.length > 0 ? (
          <ul className="history-list">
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
