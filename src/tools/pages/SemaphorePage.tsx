import { Delete } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { NUMERAL, REST, SEMAPHORE, textToSemaphore } from '../../converters/semaphore'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { SemaphoreFigure } from '../../components/tool/SemaphoreFigure'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

const LETTERS = Object.keys(SEMAPHORE).sort()
const DIGIT_OF: Record<string, string> = { A: '1', B: '2', C: '3', D: '4', E: '5', F: '6', G: '7', H: '8', I: '9', K: '0' }

export default function SemaphorePage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<'encode' | 'decode'>(q.get('mode') === 'decode' ? 'decode' : 'encode')
  const [input, setInput] = useState(q.get('input') ?? '')
  // Abgelesene Zeichen (Buchstaben, ' ' oder '#' für das Zahlenzeichen)
  const [read, setRead] = useState<string[]>([])
  const text = useDeferredValue(input)
  const signs = useMemo(() => textToSemaphore(text), [text])

  // Ablesen: nach dem Zahlenzeichen gelten A–I, K als Ziffern, bis J (Buchstaben) oder eine Pause kommt
  const decoded = useMemo(() => {
    let out = ''
    let num = false
    for (const c of read) {
      if (c === '#') num = true
      else if (c === ' ') {
        out += ' '
        num = false
      } else if (num && c === 'J') num = false
      else out += num && DIGIT_OF[c] ? DIGIT_OF[c] : c
    }
    return out
  }, [read])

  const output = mode === 'encode' ? signs.map((s) => (s.kind === 'letter' ? s.char : s.kind === 'space' ? ' ' : '#')).join('') : decoded
  useHistoryRecorder({ tool: 'semaphore', mode, input: mode === 'encode' ? text : decoded, output, params: { input: mode === 'encode' ? text : decoded, mode } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.semaphore')} />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encode', label: t('sema.encode') },
          { value: 'decode', label: t('sema.decode') },
        ]}
      />
      {mode === 'encode' && (
        <>
          <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
          <figure className="display sema-strip" aria-label={`${t('tool.semaphore')}: ${output}`}>
            <figcaption className="dtag">{t('sema.flags')}</figcaption>
            {signs.length === 0 ? (
              <p className="output-card__empty">{t('io.empty')}</p>
            ) : (
              <ol className="sema-strip__list" aria-hidden="true">
                {signs.map((s, i) => (
                  <li key={i} className={s.kind === 'space' ? 'is-space' : undefined}>
                    <SemaphoreFigure arms={s.arms} />
                    <span>{s.kind === 'letter' ? s.char : s.kind === 'numeral' ? '#' : '␣'}</span>
                  </li>
                ))}
              </ol>
            )}
          </figure>
          <p className="hint">{t('sema.hint')}</p>
        </>
      )}
      {mode === 'decode' && (
        <>
          <p className="hint">{t('sema.pickHint')}</p>
          <div className="sema-picker" role="group" aria-label={t('sema.picker')}>
            {LETTERS.map((c) => (
              <button key={c} type="button" className="key sema-picker__key" onClick={() => setRead((r) => [...r, c])} aria-label={c}>
                <SemaphoreFigure arms={SEMAPHORE[c]} size={48} />
                <span>{c}</span>
              </button>
            ))}
            <button type="button" className="key sema-picker__key" onClick={() => setRead((r) => [...r, '#'])} aria-label={t('sema.numeral')}>
              <SemaphoreFigure arms={NUMERAL} size={48} />
              <span>#</span>
            </button>
            <button type="button" className="key sema-picker__key" onClick={() => setRead((r) => [...r, ' '])} aria-label={t('sema.space')}>
              <SemaphoreFigure arms={REST} size={48} />
              <span>␣</span>
            </button>
            <button type="button" className="key sema-picker__key" onClick={() => setRead((r) => r.slice(0, -1))} aria-label={t('t9.delete')} disabled={!read.length}>
              <Delete size={26} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
      <OutputCard text={output} />
    </div>
  )
}
