import { useMemo, type CSSProperties } from 'react'
import { useT } from '../../i18n/useT'

/** Leuchtende Häufigkeitsbalken der Buchstaben eines Textes (für Caesar und Vigenère). */
export function FreqBars({ text, chars }: { text: string; chars: string[] }) {
  const t = useT()
  const counts = useMemo(() => {
    const index = new Map<string, number>()
    chars.forEach((c, i) => {
      index.set(c, i)
      index.set(c.toLowerCase(), i)
    })
    index.set('ß', chars.indexOf('ẞ'))
    const out = new Array<number>(chars.length).fill(0)
    for (const ch of text.normalize('NFC')) {
      const i = index.get(ch)
      if (i !== undefined && i >= 0) out[i]++
    }
    return out
  }, [text, chars])
  const max = Math.max(1, ...counts)
  const top = counts
    .map((n, i) => ({ n, ch: chars[i] }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)

  return (
    <figure className="display freq">
      <figcaption className="dtag">{t('freq.title')}</figcaption>
      <div className="freq__bars" aria-hidden="true">
        {chars.map((ch, i) => (
          <span key={ch} className={`freq__col${counts[i] === max && counts[i] > 0 ? ' is-max' : ''}`}>
            <span className="freq__bar" style={{ '--h': counts[i] / max } as CSSProperties} />
            <span className="freq__ch">{ch}</span>
          </span>
        ))}
      </div>
      <p className="sr-only">
        {t('freq.label')}: {top.map((x) => `${x.ch} ${x.n}`).join(', ') || '–'}
      </p>
    </figure>
  )
}
