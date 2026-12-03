import { Delete } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { buildDictionary, KEYS, multitapDecode, multitapEncode, t9Decode, t9Encode, type Dictionary } from '../../converters/t9'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useCompute } from '../../workers/useCompute'
import { useT } from '../../i18n/useT'

type Mode = 'encode' | 'decode'
type Variant = 't9' | 'multitap'

// Wörterbuch erst laden, wenn T9 entschlüsselt wird (~80 KB)
let dictPromise: Promise<Dictionary> | null = null
const loadDict = () =>
  (dictPromise ??= import('../../converters/t9words')
    .then((m) => buildDictionary(m.WORDS_DE, m.WORDS_EN))
    .catch((e) => {
      dictPromise = null
      throw e
    }))

const PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'pause']

export default function T9Page() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<Mode>(q.get('mode') === 'decode' ? 'decode' : 'encode')
  const [variant, setVariant] = useState<Variant>(q.get('variant') === 'multitap' ? 'multitap' : 't9')
  const [input, setInput] = useState(q.get('input') ?? '')
  const [dict, setDict] = useState<Dictionary | null>(null)
  // Gewählte Vorschläge gelten nur für genau diese Eingabe
  const [picked, setPicked] = useState<{ key: string; map: Record<number, number> }>({ key: '', map: {} })
  const text = useDeferredValue(input)

  useEffect(() => {
    if (mode === 'decode' && variant === 't9' && !dict) void loadDict().then(setDict, () => undefined)
  }, [mode, variant, dict])
  const words = useMemo(() => (mode === 'decode' && variant === 't9' && dict ? t9Decode(text, dict) : null), [mode, variant, text, dict])
  // Satzzusammenhang (Mini-LLM im Worker): Vorauswahl unter gleichwertigen Wörtern
  const ambiguous = !!words && words.some((w) => w.options.length > 1)
  const { result: context } = useCompute('t9Context', ambiguous && words ? [words.map((w) => w.options)] : null, 300)
  const choiceKey = `${mode}|${variant}|${text}`
  const choice = useMemo(() => {
    const own = picked.key === choiceKey ? picked.map : {}
    const base: Record<number, number> = {}
    context?.forEach((k, i) => (base[i] = k))
    return { ...base, ...own }
  }, [picked, choiceKey, context])
  const setChoice = (f: (c: Record<number, number>) => Record<number, number>) => setPicked({ key: choiceKey, map: f(choice) })

  const result = useMemo(() => {
    if (mode === 'encode') return { output: variant === 't9' ? t9Encode(text) : multitapEncode(text), error: false }
    if (variant === 'multitap') {
      const r = multitapDecode(text)
      return { output: r ?? '', error: r === null }
    }
    if (words === null) return { output: '', error: !!dict && !!text.trim() }
    return { output: words.map((w, i) => w.options[choice[i] ?? 0] ?? '').join(' '), error: false }
  }, [mode, variant, text, words, choice, dict])

  useHistoryRecorder({ tool: 't9', mode, input: text, output: result.output, params: { input: text, mode, variant } })

  const press = (k: string) => {
    if (k === 'del') setInput((s) => [...s].slice(0, -1).join(''))
    else if (k === 'pause') setInput((s) => (s && !s.endsWith(' ') ? s + ' ' : s))
    // Multi-Tap: neue Taste beginnt eine neue Gruppe
    else setInput((s) => (variant === 'multitap' && s && !s.endsWith(' ') && s[s.length - 1] !== k ? `${s} ${k}` : s + k))
  }

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.t9')} />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encode', label: t('t9.encode') },
          { value: 'decode', label: t('t9.decode') },
        ]}
      />
      <Segmented
        label={t('opt.variant')}
        value={variant}
        onChange={setVariant}
        options={[
          { value: 't9', label: 'T9' },
          { value: 'multitap', label: t('t9.multitap') },
        ]}
      />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={mode === 'decode' ? t('common.eg', { x: variant === 't9' ? '42556 9358' : '44 2 555 555 666' }) : t('io.placeholder')} />
      {mode === 'decode' && (
        <div className="phone-pad" role="group" aria-label={t('t9.keypad')}>
          {PAD.map((k) => (
            <button
              key={k}
              type="button"
              className="key phone-pad__key"
              onClick={() => press(k)}
              aria-label={k === 'del' ? t('t9.delete') : k === 'pause' ? t('t9.pause') : `${k} ${KEYS[k] ?? ''}`.trim()}
            >
              {k === 'del' ? (
                <Delete size={20} aria-hidden="true" />
              ) : k === 'pause' ? (
                <span className="phone-pad__sub">␣</span>
              ) : (
                <>
                  <span className="phone-pad__num">{k}</span>
                  <span className="phone-pad__sub">{k === '0' ? '␣' : (KEYS[k] ?? '').toUpperCase()}</span>
                </>
              )}
            </button>
          ))}
        </div>
      )}
      {result.error && (
        <p className="hint hint--error" role="alert">
          {t('err.t9')}
        </p>
      )}
      <OutputCard
        text={result.output}
        workbench={mode === 'encode' || variant === 'multitap' ? { input: text, op: mode === 'encode' ? (variant === 't9' ? 't9-encode' : 'multitap-encode') : 'multitap-decode' } : undefined}
      />
      {words && words.length > 0 && (
        <section className="card" aria-label={t('t9.words')}>
          <h2 className="label">{t('t9.words')}</h2>
          <ul className="chips t9-words">
            {words.map((w, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={`chip${w.known ? '' : ' chip--guess'}`}
                  disabled={w.options.length < 2}
                  onClick={() => setChoice((c) => ({ ...c, [i]: ((c[i] ?? 0) + 1) % w.options.length }))}
                  aria-label={t('t9.next', { w: w.options[choice[i] ?? 0], n: w.options.length })}
                >
                  {w.options[choice[i] ?? 0]}
                  {w.options.length > 1 && <span className="mono t9-words__n">{`${(choice[i] ?? 0) + 1}/${w.options.length}`}</span>}
                </button>
              </li>
            ))}
          </ul>
          {context && <p className="hint">{t('t9.context')}</p>}
          <p className="hint">{t('t9.hint')}</p>
        </section>
      )}
    </div>
  )
}
