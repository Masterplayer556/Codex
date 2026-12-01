import { X } from 'lucide-react'
import { describeEntry, entryHref, formatDateTime } from '../history/describe'
import type { HistoryEntry } from '../history/types'
import { useT } from '../i18n/useT'

const short = (s: string, n = 60) => {
  const one = s.replace(/\s+/g, ' ').trim()
  return one.length > n ? one.slice(0, n - 1) + '…' : one
}

export function HistoryItem({ entry, onDelete, showOwner }: { entry: HistoryEntry; onDelete?: () => void; showOwner?: boolean }) {
  const t = useT()
  return (
    <li className="history-row">
      <a className="history-item" href={entryHref(entry)}>
        <span className="history-item__main mono">
          {short(entry.input, 40)} → {short(entry.output, 40)}
        </span>
        <span className="history-item__meta">
          {showOwner && <span className={`owner-badge owner-badge--${entry.owner}`}>{t(entry.owner === 'me' ? 'history.me' : 'history.guest')}</span>}
          {describeEntry(entry, t)} · {formatDateTime(entry.time)}
        </span>
      </a>
      {onDelete && (
        <button type="button" className="icon-btn" aria-label={t('history.delete')} onClick={onDelete}>
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </li>
  )
}
