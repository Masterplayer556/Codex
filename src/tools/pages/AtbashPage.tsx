import { useDeferredValue, useMemo, useState } from 'react'
import { resolveAlphabet } from '../../ciphers/alphabet'
import { atbash } from '../../ciphers/atbash'
import { AlphabetSetting } from '../../components/tool/AlphabetSetting'
import { FreqBars } from '../../components/tool/FreqBars'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { UmlautSetting } from '../../components/tool/UmlautSetting'
import { useLetterOptions } from '../../components/tool/useLetterOptions'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

export default function AtbashPage() {
  const t = useT()
  const q = useToolQuery()
  const [input, setInput] = useState(q.get('input') ?? '')
  const { umlaut, setUmlaut, alphabet, setAlphabet } = useLetterOptions(q)
  const text = useDeferredValue(input)
  const abc = useMemo(() => resolveAlphabet({ umlaut, alphabet }), [umlaut, alphabet])
  const output = useMemo(() => atbash(text, { umlaut, alphabet }), [text, umlaut, alphabet])

  // Welche Buchstaben kommen in der Eingabe vor? (für die Spiegel-Tabelle)
  const used = useMemo(() => {
    const s = new Set<number>()
    for (const ch of text.normalize('NFC')) {
      const e = abc.lookup.get(ch)
      if (e) s.add(e.i)
    }
    return s
  }, [text, abc])

  useHistoryRecorder({ tool: 'atbash', mode: 'apply', input: text, output, params: { input: text, umlaut, ...(alphabet ? { alphabet } : {}) } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.atbash')} info="atbash" />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      {abc.size <= 60 && (
        <figure className="display mirror" aria-label={t('atbash.mirrorLabel')}>
          <figcaption className="dtag">{t('atbash.mirror')}</figcaption>
          <div className="mirror__grid" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${Math.ceil(abc.size / 2)}, minmax(0, 1fr))` }}>
            {abc.chars.slice(0, Math.ceil(abc.size / 2)).map((ch, i) => {
              const j = abc.size - 1 - i
              const on = used.has(i) || used.has(j)
              return (
                <span key={ch} className={`mirror__pair${on ? ' is-on' : ''}`}>
                  <span>{ch}</span>
                  <span className="mirror__link" />
                  <span>{abc.chars[j]}</span>
                </span>
              )
            })}
          </div>
        </figure>
      )}
      <UmlautSetting value={umlaut} onChange={setUmlaut} />
      <AlphabetSetting value={alphabet} onChange={setAlphabet} defaultLabel={umlaut === 'with' ? 'A–Z ÄÖÜß' : 'A–Z'} />
      <OutputCard text={output} workbench={{ input: text, op: 'atbash', params: { umlaut } }} />
      {output && abc.size <= 60 && <FreqBars text={output} chars={abc.chars} />}
    </div>
  )
}
