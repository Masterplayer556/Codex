import { useSettings } from '../settings/useSettings'
import type { Lang } from '../settings/settings'

const LANGS: { value: Lang; label: string; name: string }[] = [
  { value: 'de', label: 'DE', name: 'Deutsch' },
  { value: 'en', label: 'EN', name: 'English' },
]

export function LangToggle() {
  const { settings, update } = useSettings()
  return (
    <div className="lang-toggle" role="group" aria-label="Sprache / Language">
      {LANGS.map((l, i) => (
        <span key={l.value} className="lang-toggle__item">
          {i > 0 && <span aria-hidden="true" className="lang-toggle__sep">|</span>}
          <button
            type="button"
            lang={l.value}
            aria-label={l.name}
            aria-pressed={settings.lang === l.value}
            onClick={() => update({ lang: l.value })}
          >
            {l.label}
          </button>
        </span>
      ))}
    </div>
  )
}
