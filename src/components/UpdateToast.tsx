import { useRegisterSW } from 'virtual:pwa-register/react'
import { useT } from '../i18n/useT'

/** Hinweis bei neuer App-Version – kein automatisches Neuladen mitten in einer Eingabe. */
export function UpdateToast() {
  const t = useT()
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Stündlich nach Updates schauen, solange die App offen ist
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })

  if (needRefresh) {
    return (
      <div className="toast glass" role="status">
        <span>{t('update.ready')}</span>
        <button type="button" className="btn btn--primary" onClick={() => void updateServiceWorker(true)}>
          {t('update.reload')}
        </button>
      </div>
    )
  }
  return null
}
