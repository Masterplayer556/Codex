import { Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState, type FormEvent } from 'react'
import { useT } from '../i18n/useT'
import { href, navigate } from '../lib/router'
import { searchTools } from '../tools/search'

export default function Home() {
  const t = useT()
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const deferred = useDeferredValue(query)
  const tools = useMemo(() => searchTools(deferred, t), [deferred, t])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    const exact = searchTools(query, t)
    if (exact.length === 1) {
      navigate(exact[0].path)
      return
    }
    // Automatische Erkennung folgt in Etappe 4
    setSubmitted(true)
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
              setSubmitted(false)
            }}
          />
          <button type="submit" className="search__btn" aria-label={t('home.searchButton')}>
            <Search size={20} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </form>
        {!query && <p className="home__hint">{t('home.hint')}</p>}

        <div className="home__results" aria-live="polite">
          {tools.length > 0 && (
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
          {submitted && tools.length === 0 && (
            <div className="card">
              <p className="small muted" style={{ margin: 0 }}>
                {t('home.detectSoon')}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="home__history" aria-labelledby="home-history">
        <div className="section-head">
          <h2 id="home-history" className="label">
            {t('home.history')}
          </h2>
          <a href={href('/history')}>{t('home.all')}</a>
        </div>
        <p className="empty">{t('home.historyEmpty')}</p>
      </section>
    </div>
  )
}
