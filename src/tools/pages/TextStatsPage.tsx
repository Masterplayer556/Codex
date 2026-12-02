import { useDeferredValue, useMemo, useState } from 'react'
import { textStats } from '../../converters/textstats'
import { FreqBars } from '../../components/tool/FreqBars'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { scoreLanguages } from '../../lang/model'
import { useT } from '../../i18n/useT'
import { formatNumber } from '../../calc/format'

const AZ = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

export default function TextStatsPage() {
  const t = useT()
  const q = useToolQuery()
  const [input, setInput] = useState(q.get('input') ?? '')
  const text = useDeferredValue(input)
  const s = useMemo(() => textStats(text), [text])
  const lang = useMemo(() => (s.letters >= 20 ? scoreLanguages(text).lang : null), [text, s.letters])
  // Koinzidenzindex deuten: Sprache (≈ 0.066–0.076), mehrere Alphabete (Vigenère), Zufall (≈ 0.038)
  const iocNote = s.letters < 40 ? 'stats.ioc.short' : s.ioc > 0.06 ? 'stats.ioc.lang' : s.ioc > 0.045 ? 'stats.ioc.poly' : 'stats.ioc.random'

  const rows: [string, string][] = [
    [t('stats.chars'), `${formatNumber(s.chars)} (${t('stats.noSpaces', { n: formatNumber(s.charsNoSpaces) })})`],
    [t('stats.letters'), formatNumber(s.letters)],
    [t('stats.digits'), formatNumber(s.digits)],
    [t('stats.words'), formatNumber(s.words)],
    [t('stats.sentences'), formatNumber(s.sentences)],
    [t('stats.lines'), formatNumber(s.lines)],
    [t('stats.avgWord'), String(s.avgWordLength)],
    [t('stats.reading'), t('stats.minutes', { n: String(s.readingMinutes) })],
    [t('stats.ioc'), String(s.ioc)],
    [t('stats.entropy'), t('stats.bits', { n: String(s.entropy) })],
    ...(lang ? ([[t('stats.lang'), t(lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')]] as [string, string][]) : []),
  ]

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.textstats')} />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      {!text.trim() ? (
        <p className="empty">{t('stats.empty')}</p>
      ) : (
        <>
          <section className="card" aria-label={t('tool.textstats')}>
            <table className="kl-table stats-table">
              <tbody>
                {rows.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td className="mono">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="hint">{t(iocNote)}</p>
          </section>
          {s.letters > 0 && <FreqBars text={text.toUpperCase()} chars={AZ} />}
          {s.topWords.length > 0 && (
            <section className="card" aria-label={t('stats.topWords')}>
              <h2 className="label">{t('stats.topWords')}</h2>
              <ol className="chips stats-words">
                {s.topWords.map((w) => (
                  <li key={w.word} className="chip">
                    {w.word} <span className="mono">{w.count}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </div>
  )
}
