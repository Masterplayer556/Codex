import { useState, useSyncExternalStore, type FormEvent } from 'react'
import { logout } from '../account/actions'
import { signInWithPassword, type SignInError } from '../account/store'
import { useAccount } from '../account/useAccount'
import { PasskeyManager, PasskeySignIn } from '../components/PasskeySection'
import { pendingCount, syncNow, syncStore } from '../history/sync'
import { formatDateTime } from '../history/describe'
import type { MessageKey } from '../i18n/de'
import { useT } from '../i18n/useT'
import { ToolHeader } from '../components/tool/ToolHeader'

export default function AccountPage() {
  const t = useT()
  const account = useAccount()
  const sync = useSyncExternalStore(syncStore.subscribe, syncStore.getSnapshot, syncStore.getSnapshot)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<SignInError | null>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(await signInWithPassword(email, password))
    setBusy(false)
    setPassword('')
  }

  const syncLine =
    sync.state === 'syncing'
      ? t('sync.syncing')
      : sync.state === 'offline'
        ? t('sync.offline')
        : sync.state === 'error'
          ? t('sync.error')
          : sync.lastSync
            ? t('sync.ok', { t: formatDateTime(sync.lastSync) })
            : t('sync.never')

  return (
    <div className="page">
      <ToolHeader eyebrow={t('app.name')} title={t('account.title')} />

      {account.status === 'unconfigured' && <p className="notice">{t('account.unconfigured')}</p>}
      {account.status === 'loading' && <p className="hint">{t('account.loading')}</p>}

      {account.status === 'user' && (
        <section className="card stack">
          <div>
            <p className="label">{t('account.signedInAs')}</p>
            <p className="account-email">{account.email}</p>
            <p className="hint">{account.isAdmin ? t('account.main') : t('account.notMain')}</p>
          </div>
          <div>
            <p className="label">{t('sync.title')}</p>
            <p className="hint" aria-live="polite">
              {syncLine}
              {sync.pending > 0 && ` · ${t('sync.pending', { n: sync.pending })}`}
            </p>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={() => void syncNow()} disabled={sync.state === 'syncing'}>
              {t('sync.now')}
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={async () => {
                setBusy(true)
                // Nicht Hochgeladenes nur nach Rückfrage verwerfen
                if ((await logout()) === 'unsynced' && window.confirm(pendingCount() === 1 ? t('account.unsyncedConfirm.one') : t('account.unsyncedConfirm', { n: pendingCount() }))) await logout(true)
                setBusy(false)
              }}
              disabled={busy}
            >
              {t('account.signOut')}
            </button>
          </div>
        </section>
      )}
      {account.status === 'user' && <PasskeyManager />}

      {(account.status === 'signedOut' || account.status === 'guest') && (
        <>
          <PasskeySignIn />
          <form className="card stack" onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="acc-email" className="label">
                {t('account.email')}
              </label>
              <input
                id="acc-email"
                className="text-input"
                type="email"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="acc-pw" className="label">
                {t('account.password')}
              </label>
              <input
                id="acc-pw"
                className="text-input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <p className="hint hint--error" role="alert">
                {t(`account.err.${error}` as MessageKey)}
              </p>
            )}
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? t('account.signingIn') : t('account.signIn')}
            </button>
          </form>
          <p className="hint">{account.status === 'guest' ? t('account.guestSession') : t('account.guestInfo')}</p>
        </>
      )}
    </div>
  )
}
