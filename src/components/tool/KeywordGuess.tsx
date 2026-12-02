import type { KeywordCipher, KeywordParams } from '../../ciphers/crack/keywordGuess'
import { useT } from '../../i18n/useT'
import { formatPercent } from '../../lib/format'
import { useState } from 'react'
import { useCompute } from '../../workers/useCompute'
import { CrackButton } from './CrackButton'

interface Props {
  cipher: KeywordCipher
  input: string
  params?: KeywordParams
  onApply: (key: string) => void
}

/** «Schlüsselwort raten»: probiert jedes Wort aus dem Wörterbuch (im Worker, abbrechbar) */
export function KeywordGuess({ cipher, input, params = {}, onApply }: Props) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [job, setJob] = useState<{ text: string; params: KeywordParams } | null>(null)
  const { result, pending, progress } = useCompute('keywordGuess', job ? [cipher, job.text, job.params] : null, 0)
  const stale = !!job && (job.text !== input || JSON.stringify(job.params) !== JSON.stringify(params))

  return (
    <details className="card details" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{t('kw.title')}</summary>
      <div className="stack">
        <p className="hint">{t('kw.hint')}</p>
        <CrackButton
          pending={pending}
          disabled={!input.trim()}
          onStart={() => setJob({ text: input, params })}
          onCancel={() => setJob(null)}
          progress={typeof progress === 'string' ? progress : null}
          stale={stale}
        />
        {result?.status === 'tooShort' && <p className="notice">{t('kw.tooShort')}</p>}
        {result?.status === 'ok' && result.candidates.length === 0 && <p className="notice">{t('crack.none')}</p>}
        {result?.status === 'ok' && result.candidates.length > 0 && (
          <ul className="kw-list">
            {result.candidates.map((c) => (
              <li key={c.key} className="kw-item">
                <div className="kw-item__text">
                  <span className="mono kw-item__key">
                    {c.key} <span className="muted">· {formatPercent(c.probability)}</span>
                  </span>
                  <span className="mono kw-item__preview">{c.text.slice(0, 60)}</span>
                </div>
                <button type="button" className="btn btn--secondary btn--small" onClick={() => onApply(c.key)}>
                  {t('kw.apply')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  )
}
