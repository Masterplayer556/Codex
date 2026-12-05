import { useDeferredValue, useMemo, useState } from 'react'
import { useAccount } from '../account/useAccount'
import { HistoryItem } from '../components/HistoryItem'
import { describeEntry } from '../history/describe'
import { EMPTY_FILTER, filterHistory, type HistoryFilter, type OwnerFilter, type Period } from '../history/filter'
import { deleteEntries, useHistory, useHistoryEnabled } from '../history/useHistory'
import { useT } from '../i18n/useT'
import { ToolHeader } from '../components/tool/ToolHeader'
import { href } from '../lib/router'
import { TOOLS } from '../tools/registry'

export default function HistoryPage() {
  const t = useT()
  const entries = useHistory()
  const enabled = useHistoryEnabled()
  const account = useAccount()
  const isMain = account.status === 'user' && account.isAdmin
  const [filter, setFilter] = useState<HistoryFilter>(EMPTY_FILTER)
  const tools = useMemo(() => [...new Set(entries.map((e) => e.tool))], [entries])
  // Tool-Filter, dessen Einträge alle gelöscht wurden, gilt nicht mehr (sonst bliebe die Liste leer, ohne dass man es sieht)
  const effective = useMemo<HistoryFilter>(() => (filter.tool === 'all' || tools.includes(filter.tool) ? filter : { ...filter, tool: 'all' }), [filter, tools])
  const f = useDeferredValue(effective)
  const label = useMemo(() => (e: Parameters<typeof describeEntry>[0]) => describeEntry(e, t), [t])
  const shown = useMemo(() => filterHistory(entries, f, label), [entries, f, label])
  const set = (patch: Partial<HistoryFilter>) => setFilter((x) => ({ ...x, ...patch }))

  const note = account.status === 'user' ? t('history.accountNote') : account.status === 'guest' ? t('history.guestSharedNote') : t('history.guestNote')

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.more')} title={t('history.title')} />
      {!enabled && (
        <p className="notice">
          {t('history.off')} <a href={href('/settings')}>{t('history.turnOn')}</a>
        </p>
      )}
      <p className="hint">{note}</p>

      {entries.length > 0 && (
        <div className="history-filters">
          <div className="field">
            <label htmlFor="h-search" className="label">
              {t('history.search')}
            </label>
            <input
              id="h-search"
              className="text-input"
              type="search"
              placeholder={t('history.searchPlaceholder')}
              value={filter.text}
              onChange={(e) => set({ text: e.target.value })}
            />
          </div>
          <div className="history-filters__row">
            <div className="field">
              <label htmlFor="h-tool" className="label">
                {t('history.filterTool')}
              </label>
              <select id="h-tool" className="select" value={effective.tool} onChange={(e) => set({ tool: e.target.value })}>
                <option value="all">{t('history.all')}</option>
                {tools.map((id) => {
                  const tool = TOOLS.find((x) => x.id === id)
                  return (
                    <option key={id} value={id}>
                      {id === 'detect' ? t('detect.title') : tool ? t(tool.name) : id}
                    </option>
                  )
                })}
              </select>
            </div>
            <div className="field">
              <label htmlFor="h-time" className="label">
                {t('history.filterTime')}
              </label>
              <select id="h-time" className="select" value={filter.period} onChange={(e) => set({ period: e.target.value as Period })}>
                <option value="all">{t('history.all')}</option>
                <option value="today">{t('history.today')}</option>
                <option value="week">{t('history.week')}</option>
                <option value="month">{t('history.month')}</option>
              </select>
            </div>
            {isMain && (
              <div className="field">
                <label htmlFor="h-owner" className="label">
                  {t('history.filterOwner')}
                </label>
                <select id="h-owner" className="select" value={filter.owner} onChange={(e) => set({ owner: e.target.value as OwnerFilter })}>
                  <option value="all">{t('history.all')}</option>
                  <option value="me">{t('history.me')}</option>
                  <option value="guest">{t('history.guest')}</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {entries.length === 0 ? (
        <p className="empty">{t('history.empty')}</p>
      ) : shown.length === 0 ? (
        <p className="empty">
          {t('history.noMatch')}{' '}
          <button type="button" className="link-btn" onClick={() => setFilter(EMPTY_FILTER)}>
            {t('history.resetFilter')}
          </button>
        </p>
      ) : (
        <>
          <div className="section-head">
            <span className="label">{shown.length === 1 ? t('history.count.one') : t('history.count', { n: shown.length })}</span>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (window.confirm(shown.length === 1 ? t('history.confirmClearShown.one') : t('history.confirmClearShown', { n: shown.length }))) void deleteEntries(shown.map((e) => e.id))
              }}
            >
              {t('history.clearShown')}
            </button>
          </div>
          <ul className="history-list">
            {shown.map((e) => (
              <HistoryItem key={e.id} entry={e} showOwner={isMain} onDelete={() => void deleteEntries([e.id])} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
