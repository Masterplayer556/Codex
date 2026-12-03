import { ChevronRight, MapPin, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useAccount } from '../account/useAccount'
import { addToCase, caseStore, createCase, deleteCase, removeFromCase, renameCase, setCaseNotes, setCaseVars, syncCases, type Case } from '../cases/cases'
import { HistoryItem } from '../components/HistoryItem'
import { ToolHeader } from '../components/tool/ToolHeader'
import { useToolQuery } from '../components/tool/useToolQuery'
import { describeEntry, formatDateTime } from '../history/describe'
import { useHistory } from '../history/useHistory'
import { useT } from '../i18n/useT'
import { href, navigate } from '../lib/router'

const useCases = () => useSyncExternalStore(caseStore.subscribe, caseStore.getSnapshot, caseStore.getSnapshot)

/** Fall-Notizbuch: Liste der Fälle oder ein Fall (?id=…) */
export default function CasesPage() {
  const q = useToolQuery()
  const cases = useCases()
  const account = useAccount()
  useEffect(() => {
    if (account.status === 'user' || account.status === 'guest') void syncCases()
  }, [account.status])
  const id = q.get('id')
  const c = id ? cases.find((x) => x.id === id) : undefined
  return c ? <CaseDetail c={c} /> : <CaseList cases={cases} missing={!!id} />
}

function CaseList({ cases, missing }: { cases: Case[]; missing: boolean }) {
  const t = useT()
  const [name, setName] = useState('')
  const create = () => {
    if (!name.trim()) return
    const c = createCase(name)
    setName('')
    navigate('/cases', { id: c.id })
  }
  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.more')} title={t('cases.title')} />
      <p className="hint">{t('cases.hint')}</p>
      {missing && <p className="notice">{t('cases.missing')}</p>}
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault()
          create()
        }}
      >
        <label className="field">
          <span className="label">{t('cases.new')}</span>
          <input className="text-input mono" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('common.eg', { x: 'GC12345' })} maxLength={100} autoCapitalize="characters" autoComplete="off" />
        </label>
        <button type="submit" className="btn btn--primary" disabled={!name.trim()}>
          <Plus size={18} aria-hidden="true" />
          {t('cases.create')}
        </button>
      </form>
      {cases.length === 0 ? (
        <p className="hint">{t('cases.empty')}</p>
      ) : (
        <ul className="history-list" aria-label={t('cases.title')}>
          {cases.map((c) => (
            <li key={c.id} className="history-row">
              <a className="history-item" href={href('/cases', { id: c.id })}>
                <span className="history-item__main mono">{c.name}</span>
                <span className="history-item__meta">
                  {c.entries.length === 1 ? t('cases.count.one') : t('cases.count', { n: c.entries.length })} · {formatDateTime(c.updatedAt)}
                </span>
              </a>
              <ChevronRight size={18} aria-hidden="true" className="cases__chev" />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function CaseDetail({ c }: { c: Case }) {
  const t = useT()
  const history = useHistory()
  const [name, setName] = useState(c.name)
  const inCase = useMemo(() => new Set(c.entries.map((e) => e.id)), [c.entries])
  const candidates = useMemo(() => history.filter((e) => !inCase.has(e.id)).slice(0, 15), [history, inCase])

  return (
    <div className="page">
      <ToolHeader eyebrow={t('cases.title')} title={c.name} />
      <p>
        <a href={href('/cases')}>← {t('cases.all')}</a>
      </p>
      <label className="field card">
        <span className="label">{t('cases.name')}</span>
        <input className="text-input mono" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} onBlur={() => renameCase(c.id, name)} autoComplete="off" />
      </label>
      <label className="field card">
        <span className="label">{t('cases.notes')}</span>
        <textarea className="text-input cases__notes" value={c.notes} onChange={(e) => setCaseNotes(c.id, e.target.value)} placeholder={t('cases.notesPh')} rows={5} />
      </label>
      <div className="card stack">
        <label className="field">
          <span className="label">{t('cases.vars')}</span>
          <input className="text-input mono" value={c.vars} onChange={(e) => setCaseVars(c.id, e.target.value)} placeholder={t('common.eg', { x: 'A=3 B=4 C=1' })} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </label>
        <a className="btn btn--secondary" href={href('/convert/coords', c.vars.trim() ? { vars: c.vars } : {})}>
          <MapPin size={18} aria-hidden="true" />
          {t('cases.toFormula')}
        </a>
      </div>

      <section className="stack" aria-labelledby="case-entries">
        <h2 id="case-entries" className="label">
          {t('cases.entries')}
        </h2>
        {c.entries.length === 0 ? (
          <p className="hint">{t('cases.noEntries')}</p>
        ) : (
          <ul className="history-list">
            {c.entries.map((e) => (
              <HistoryItem key={e.id} entry={{ ...e, owner: 'me', synced: true }} onDelete={() => removeFromCase(c.id, e.id)} />
            ))}
          </ul>
        )}
      </section>

      <details className="card details" open={c.entries.length === 0 && candidates.length > 0}>
        <summary>{t('cases.fromHistory')}</summary>
        {candidates.length === 0 ? (
          <p className="hint">{t('cases.historyEmpty')}</p>
        ) : (
          <ul className="cases__pick">
            {candidates.map((e) => (
              <li key={e.id}>
                <button type="button" className="cases__add" onClick={() => addToCase(c.id, e)} aria-label={t('cases.add', { x: describeEntry(e, t) })}>
                  <Plus size={16} aria-hidden="true" />
                  <span className="mono">{(e.output || e.input).replace(/\s+/g, ' ').slice(0, 50)}</span>
                  <span className="history-item__meta">
                    {describeEntry(e, t)} · {formatDateTime(e.time)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>

      <button
        type="button"
        className="btn btn--secondary btn--danger"
        onClick={() => {
          if (window.confirm(t('cases.confirmDelete', { x: c.name }))) {
            deleteCase(c.id)
            navigate('/cases')
          }
        }}
      >
        <Trash2 size={18} aria-hidden="true" />
        {t('cases.delete')}
      </button>
    </div>
  )
}
