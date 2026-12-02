import { useMemo, useState } from 'react'
import { CopyValue } from '../../components/CopyValue'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { parseTime, relative } from '../../converters/timestamp'
import { useHistoryRecorder } from '../../history/useHistory'
import { useSettings } from '../../settings/useSettings'
import { useT } from '../../i18n/useT'

export default function TimestampPage() {
  const t = useT()
  const q = useToolQuery()
  const { settings } = useSettings()
  const [input, setInput] = useState(() => q.get('input') ?? String(Math.floor(Date.now() / 1000)))
  // Bezugszeit für «relativ»: beim Öffnen bzw. bei «Jetzt» festgehalten
  const [now, setNow] = useState(() => Date.now())
  const info = useMemo(() => parseTime(input), [input])
  const local = info
    ? new Intl.DateTimeFormat(settings.lang === 'en' ? 'en-GB' : 'de-CH', { dateStyle: 'full', timeStyle: 'medium' }).format(new Date(info.ms))
    : ''

  useHistoryRecorder({ tool: 'timestamp', mode: 'convert', input, output: info ? info.iso : '', params: { input } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.timestamp')} />
      <TextInputCard label={t('time.input')} value={input} onChange={setInput} placeholder="1700000000" single />
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => {
          const n = Date.now()
          setNow(n)
          setInput(String(Math.floor(n / 1000)))
        }}
      >
        {t('time.now')}
      </button>
      {info ? (
        <section className="display copy-list" aria-label={t('io.output')}>
          <CopyValue label={t('time.unixS')} value={String(info.seconds)} note={info.wasMs ? t('time.msHint') : undefined} />
          <CopyValue label={t('time.unixMs')} value={String(info.ms)} />
          <CopyValue label={t('time.utc')} value={info.iso} />
          <CopyValue label={t('time.local')} value={local} />
          <CopyValue label={t('time.relative')} value={relative(info.ms, now, settings.lang)} />
        </section>
      ) : (
        input.trim() && <p className="hint hint--error">{t('time.invalid')}</p>
      )}
    </div>
  )
}
