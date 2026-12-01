import { historyStore } from '../history/store'
import { useHistory, useHistoryEnabled } from '../history/useHistory'
import { HistoryItem } from '../components/HistoryItem'
import { useT } from '../i18n/useT'
import { href } from '../lib/router'

export default function HistoryPage() {
  const t = useT()
  const entries = useHistory()
  const enabled = useHistoryEnabled()
  return (
    <div className="page">
      <h1 className="page-title">{t('history.title')}</h1>
      {!enabled && (
        <p className="notice">
          {t('history.off')} <a href={href('/settings')}>{t('history.turnOn')}</a>
        </p>
      )}
      <p className="hint">{t('history.guestNote')}</p>
      {entries.length === 0 ? (
        <p className="empty">{t('history.empty')}</p>
      ) : (
        <>
          <div className="section-head">
            <span className="label">{t('history.count', { n: entries.length })}</span>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (window.confirm(t('history.confirmClear'))) void historyStore.clear()
              }}
            >
              {t('history.clear')}
            </button>
          </div>
          <ul className="history-list">
            {entries.map((e) => (
              <HistoryItem key={e.id} entry={e} onDelete={() => void historyStore.remove(e.id)} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
