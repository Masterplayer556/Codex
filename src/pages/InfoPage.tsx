import type { MessageKey } from '../i18n/de'
import { useT } from '../i18n/useT'

/** Einfache Seite mit Titel und Hinweis (Platzhalter für spätere Etappen). */
export default function InfoPage({ title, text }: { title: MessageKey; text: MessageKey }) {
  const t = useT()
  return (
    <div className="page">
      <h1 className="page-title">{t(title)}</h1>
      <div className="card">
        <p className="small muted" style={{ margin: 0 }}>
          {t(text)}
        </p>
      </div>
    </div>
  )
}
