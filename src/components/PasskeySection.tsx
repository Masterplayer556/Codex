import { ScanFace, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { deletePasskey, listPasskeys, passkeySupported, registerPasskey, signInWithPasskey, type PasskeyError, type PasskeyInfo } from '../account/store'
import { formatDateTime } from '../history/describe'
import type { MessageKey } from '../i18n/de'
import { useT } from '../i18n/useT'

const errKey = (e: PasskeyError) => `passkey.err.${e}` as MessageKey

/** Anmelden mit Face ID (abgemeldet) */
export function PasskeySignIn() {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<PasskeyError | null>(null)
  if (!passkeySupported()) return null
  return (
    <div className="passkey-signin">
      <button
        type="button"
        className="btn btn--primary passkey-btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          setError(await signInWithPasskey())
          setBusy(false)
        }}
      >
        <ScanFace size={22} aria-hidden="true" />
        {t('passkey.signIn')}
      </button>
      {error && error !== 'cancelled' && (
        <p className="hint hint--error" role="alert">
          {t(errKey(error))}
        </p>
      )}
      <p className="eng passkey-or">{t('passkey.or')}</p>
    </div>
  )
}

/** Face ID für das angemeldete Konto einrichten und verwalten */
export function PasskeyManager() {
  const t = useT()
  const [list, setList] = useState<PasskeyInfo[] | null>(null)
  const [error, setError] = useState<PasskeyError | null>(null)
  const [added, setAdded] = useState(false)
  const [busy, setBusy] = useState(false)

  // Liste laden; «reload» hochzählen lädt neu (nach Hinzufügen/Entfernen)
  const [reload, setReload] = useState(0)
  const load = () => setReload((n) => n + 1)
  useEffect(() => {
    let alive = true
    void listPasskeys().then((r) => {
      if (!alive) return
      if (typeof r === 'string') {
        setError(r)
        setList([])
      } else setList(r)
    })
    return () => {
      alive = false
    }
  }, [reload])

  return (
    <section className="card stack" aria-labelledby="passkey-title">
      <div>
        <h2 id="passkey-title" className="label">
          {t('passkey.title')}
        </h2>
        <p className="hint">{t('passkey.info')}</p>
      </div>
      {list && list.length > 0 && (
        <ul className="history-list">
          {list.map((p) => (
            <li key={p.id} className="history-row">
              <span className="history-item">
                <span className="history-item__main">{p.friendly_name || t('passkey.unnamed')}</span>
                <span className="history-item__meta">{t('passkey.created', { t: formatDateTime(Date.parse(p.created_at)) })}</span>
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-label={`${t('passkey.delete')}: ${p.friendly_name || t('passkey.unnamed')}`}
                onClick={async () => {
                  const e = await deletePasskey(p.id)
                  if (e) setError(e)
                  else load()
                }}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {list && list.length === 0 && !error && <p className="hint">{t('passkey.none')}</p>}
      {added && <p className="notice">{t('passkey.added')}</p>}
      {error && error !== 'cancelled' && (
        <p className="hint hint--error" role="alert">
          {t(errKey(error))}
        </p>
      )}
      {passkeySupported() ? (
        <button
          type="button"
          className="btn btn--secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setAdded(false)
            const e = await registerPasskey()
            setError(e)
            if (!e) {
              setAdded(true)
              load()
            }
            setBusy(false)
          }}
        >
          <ScanFace size={20} aria-hidden="true" />
          {t('passkey.add')}
        </button>
      ) : (
        <p className="hint">{t('passkey.err.unsupported')}</p>
      )}
    </section>
  )
}
