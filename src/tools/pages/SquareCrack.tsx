import { useState } from 'react'
import { ABC25, onlyAlphabet } from '../../ciphers/squares'
import { Segmented } from '../../components/Segmented'
import { CandidateList } from '../../components/tool/CandidateList'
import { CrackButton } from '../../components/tool/CrackButton'
import { useT } from '../../i18n/useT'
import { useCompute } from '../../workers/useCompute'

type Lang = 'auto' | 'de' | 'en'

interface Props {
  kind: 'bifid' | 'foursquare'
  input: string
  /** Bifid: Blocklänge (0 = ganzer Text) */
  period?: number
  /** Gefundenen Schlüssel übernehmen (Bifid: Quadrat; Vierquadrat: zwei Quadrate) */
  onApply: (keys: string[]) => void
}

/** Knacken für Bifid und Vierquadrat: Suche im Worker mit Abbrechen und Zwischenstand */
export function SquareCrack({ kind, input, period = 0, onApply }: Props) {
  const t = useT()
  const [lang, setLang] = useState<Lang>('auto')
  const [job, setJob] = useState<{ text: string; period: number; lang: Lang; seed: number } | null>(null)
  const bifid = useCompute('bifidCrack', kind === 'bifid' && job ? [job.text, job.period, job.lang, 25000] : null, 0)
  const four = useCompute('foursquareCrack', kind === 'foursquare' && job ? [job.text, job.lang, 25000] : null, 0)
  const { result: crack, pending, progress } = kind === 'bifid' ? bifid : four
  const best = crack?.status === 'ok' ? crack.candidates[0] : undefined

  return (
    <div className="stack" aria-busy={pending}>
      <p className="hint">{t(kind === 'bifid' ? 'sqcrack.bifidHint' : 'sqcrack.fourHint')}</p>
      <Segmented
        label={t('opt.language')}
        value={lang}
        onChange={setLang}
        options={[
          { value: 'auto', label: t('pf.lang.auto') },
          { value: 'de', label: t('crack.lang.de') },
          { value: 'en', label: t('crack.lang.en') },
        ]}
      />
      <CrackButton
        pending={pending}
        disabled={!onlyAlphabet(input, ABC25)}
        onStart={() => setJob((j) => ({ text: input, period, lang, seed: (j?.seed ?? 0) + 1 }))}
        onCancel={() => setJob(null)}
        progress={typeof progress === 'string' ? progress : null}
        stale={!!job && (job.text !== input || job.period !== period)}
      />
      {crack?.status === 'tooShort' && <p className="notice">{t('crack.tooShort', { n: crack.letters, min: crack.minLetters })}</p>}
      {crack?.status === 'ok' && crack.candidates.length === 0 && <p className="notice">{t('crack.none')}</p>}
      {crack?.status === 'ok' && best && (
        <>
          {!crack.solved && <p className="notice">{t('sqcrack.unsure')}</p>}
          <CandidateList
            candidates={crack.candidates.map((c) => ({
              id: c.key,
              title: `${c.key.split('|').map((k) => k.slice(0, 5) + '…').join(' / ')}${c.lang ? ` · ${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}` : ''}`,
              text: c.text,
              probability: c.probability,
            }))}
            onApply={(key) => onApply(key.split('|'))}
            workbench={
              kind === 'bifid'
                ? { input: job?.text ?? '', op: 'bifid-decrypt', params: { key: best.key, period: String(job?.period ?? period) } }
                : { input: job?.text ?? '', op: 'foursquare-decrypt', params: { key1: best.key.split('|')[0], key2: best.key.split('|')[1], merge: 'ij' } }
            }
          />
        </>
      )}
    </div>
  )
}
