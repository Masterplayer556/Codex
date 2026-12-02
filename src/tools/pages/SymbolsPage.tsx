import { Delete, Space, Trash2 } from 'lucide-react'
import { memo, useMemo, useState } from 'react'
import {
  fromMayaDigits,
  mayaEncode,
  mayaGeometry,
  rosicrucianEncode,
  rosicrucianGeometry,
  rosicrucianLetter,
  type SymbolGeometry,
} from '../../ciphers/symbolAlphabets'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

type Alphabet = 'rosicrucian' | 'maya'
type Mode = 'encode' | 'decode'

const Glyph = memo(function Glyph({ g, size = 30, label }: { g: SymbolGeometry; size?: number; label?: string }) {
  const d = g.lines.map((l) => l.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('')).join('')
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="pigpen-glyph" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {d && <path d={d} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />}
      {g.paths?.map((p, i) => <path key={i} d={p} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" />)}
      {g.dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.9} fill="currentColor" />
      ))}
    </svg>
  )
})

/** Maya-Zahl: Stellen übereinander, höchste oben */
function MayaStack({ digits, size = 30 }: { digits: number[]; size?: number }) {
  return (
    <span className="maya-stack">
      {digits.map((d, i) => (
        <Glyph key={i} g={mayaGeometry(d)} size={size} label={String(d)} />
      ))}
    </span>
  )
}

export default function SymbolsPage() {
  const t = useT()
  const q = useToolQuery()
  const [alphabet, setAlphabet] = useState<Alphabet>(q.get('alphabet') === 'maya' ? 'maya' : 'rosicrucian')
  const [mode, setMode] = useState<Mode>(q.get('mode') === 'decode' ? 'decode' : 'encode')
  const [input, setInput] = useState(q.get('input') ?? '')
  // Entschlüsseln: Rosenkreuzer = Buchstaben, Maya = Zahlen aus Stellen (je Zahl eine Liste)
  const [letters, setLetters] = useState('')
  const [numbers, setNumbers] = useState<number[][]>([[]])

  const rosi = useMemo(() => (alphabet === 'rosicrucian' && mode === 'encode' ? rosicrucianEncode(input) : []), [alphabet, mode, input])
  const maya = useMemo(() => (alphabet === 'maya' && mode === 'encode' ? mayaEncode(input) : []), [alphabet, mode, input])
  const decodedNumbers = numbers.filter((n) => n.length).map((n) => fromMayaDigits(n))
  const output = mode === 'encode' ? '' : alphabet === 'rosicrucian' ? letters : decodedNumbers.join(' ')

  useHistoryRecorder({ tool: 'symbols', mode: `${alphabet}-${mode}`, input: mode === 'encode' ? input : output, output, params: { alphabet, mode, input } })

  const addDigit = (d: number) => setNumbers((ns) => [...ns.slice(0, -1), [...ns[ns.length - 1], d]])
  const backspace = () =>
    alphabet === 'rosicrucian'
      ? setLetters((s) => s.slice(0, -1))
      : setNumbers((ns) => {
          const last = ns[ns.length - 1]
          if (last.length) return [...ns.slice(0, -1), last.slice(0, -1)]
          return ns.length > 1 ? ns.slice(0, -1) : ns
        })
  const space = () => (alphabet === 'rosicrucian' ? setLetters((s) => (s && !s.endsWith(' ') ? s + ' ' : s)) : setNumbers((ns) => (ns[ns.length - 1].length ? [...ns, []] : ns)))
  const clear = () => (alphabet === 'rosicrucian' ? setLetters('') : setNumbers([[]]))

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.symbols')} />
      <Segmented
        label={t('symbols.alphabet')}
        value={alphabet}
        onChange={setAlphabet}
        options={[
          { value: 'rosicrucian', label: t('symbols.rosicrucian') },
          { value: 'maya', label: t('symbols.maya') },
        ]}
      />
      <Segmented
        label={t('mode.label')}
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encode', label: t(alphabet === 'maya' ? 'symbols.toSymbols.maya' : 'symbols.toSymbols') },
          { value: 'decode', label: t(alphabet === 'maya' ? 'symbols.fromSymbols.maya' : 'symbols.fromSymbols') },
        ]}
      />
      <p className="hint">{t(alphabet === 'maya' ? 'symbols.maya.hint' : 'symbols.rosicrucian.hint')}</p>

      {mode === 'encode' ? (
        <>
          <TextInputCard label={t('io.input')} value={input} onChange={setInput} example={alphabet === 'maya' ? '2025' : 'GEHEIM'} />
          <section className="display symbols-out" aria-label={t('io.output')}>
            <p className="dtag">{t('io.output')}</p>
            <div className="symbols-out__row">
              {alphabet === 'rosicrucian'
                ? rosi.map((tk, i) =>
                    tk.kind === 'symbol' ? (
                      <Glyph key={i} g={rosicrucianGeometry(tk.cell, tk.pos)} label={rosicrucianLetter(tk.cell, tk.pos) ?? undefined} />
                    ) : /\s/.test(tk.ch) ? (
                      <span key={i} className="symbols-out__gap" />
                    ) : (
                      <span key={i} className="pigpen-char">
                        {tk.ch}
                      </span>
                    ),
                  )
                : maya.map((tk, i) =>
                    typeof tk === 'string' ? (
                      <span key={i} className="pigpen-char">
                        {tk}
                      </span>
                    ) : (
                      <span key={i} className="maya-num">
                        <MayaStack digits={tk} />
                        <span className="mono maya-num__dec">{tk.join('·')}</span>
                      </span>
                    ),
                  )}
              {!input.trim() && <span className="output-card__empty">{t('io.empty')}</span>}
            </div>
          </section>
        </>
      ) : (
        <>
          <OutputCard text={output}>
            {output ? <span className="mono">{output}</span> : undefined}
          </OutputCard>
          {alphabet === 'maya' && (
            <div className="symbols-out__row maya-preview" aria-hidden="true">
              {numbers.map((n, i) => (n.length ? <MayaStack key={i} digits={n} size={24} /> : null))}
            </div>
          )}
          <section className="pp-keyboard" aria-label={t('symbols.keyboard')}>
            {alphabet === 'rosicrucian' ? (
              <div className="rosi-keys">
                {Array.from({ length: 9 }, (_, cell) => (
                  <div key={cell} className="rosi-keys__cell">
                    {[0, 1, 2].map((pos) => {
                      const ch = rosicrucianLetter(cell, pos)
                      return ch ? (
                        <button key={pos} type="button" className="pp-key rosi-key" aria-label={ch} onClick={() => setLetters((s) => s + ch)}>
                          <Glyph g={rosicrucianGeometry(cell, pos)} size={24} />
                        </button>
                      ) : null
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <div className="maya-keys">
                {Array.from({ length: 20 }, (_, d) => (
                  <button key={d} type="button" className="pp-key" aria-label={String(d)} onClick={() => addDigit(d)}>
                    <Glyph g={mayaGeometry(d)} size={26} />
                  </button>
                ))}
              </div>
            )}
            <div className="pp-keyboard__actions">
              <button type="button" className="pp-key pp-key--wide" aria-label={t(alphabet === 'maya' ? 'symbols.nextNumber' : 'pigpen.space')} onClick={space}>
                <Space size={20} aria-hidden="true" />
              </button>
              <button type="button" className="pp-key" aria-label={t('pigpen.backspace')} onClick={backspace}>
                <Delete size={20} aria-hidden="true" />
              </button>
              <button type="button" className="pp-key" aria-label={t('pigpen.clear')} onClick={clear}>
                <Trash2 size={20} aria-hidden="true" />
              </button>
            </div>
            {alphabet === 'maya' && <p className="hint">{t('symbols.maya.keysHint')}</p>}
          </section>
        </>
      )}
    </div>
  )
}

