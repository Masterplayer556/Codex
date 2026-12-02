import { Lightbulb, Play, Square } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_SYMBOLS, fromSymbols, isDefaultSymbols, looksLikeMorse, morseTimeline, morseToText, textToMorse, timelineDuration, withSymbols, type MorseSymbols } from '../../converters/morse'
import { playTimeline, type Playback } from '../../converters/morseAudio'
import { MorseLight } from '../../components/MorseLight'
import { MorseListen } from '../../components/morse/MorseListen'
import { MorseTap } from '../../components/morse/MorseTap'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { Stepper } from '../../components/tool/Stepper'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { UmlautSetting } from '../../components/tool/UmlautSetting'
import { useLetterOptions } from '../../components/tool/useLetterOptions'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useT } from '../../i18n/useT'
import { useHistoryRecorder } from '../../history/useHistory'
import { useSettings } from '../../settings/useSettings'
import { clampTo, MORSE_TONE, MORSE_WPM } from '../../settings/settings'

type Mode = 'toMorse' | 'toText'

const PRESETS: { id: string; s: MorseSymbols }[] = [
  { id: '. -', s: DEFAULT_SYMBOLS },
  { id: '· −', s: { dot: '·', dash: '−', letter: ' ', word: ' / ' } },
  { id: '0 1', s: { dot: '0', dash: '1', letter: ' ', word: ' / ' } },
  { id: 'di dah', s: { dot: 'di', dash: 'dah', letter: ' ', word: ' / ' } },
]

export default function MorsePage() {
  const t = useT()
  const q = useToolQuery()
  const { settings } = useSettings()
  const initialInput = q.get('input') ?? ''
  const [tab, setTab] = useState<'convert' | 'tap' | 'listen'>(q.get('tab') === 'tap' ? 'tap' : q.get('tab') === 'listen' ? 'listen' : 'convert')
  const [mode, setMode] = useState<Mode>(
    q.get('mode') === 'toText' || (q.get('mode') !== 'toMorse' && looksLikeMorse(initialInput)) ? 'toText' : 'toMorse',
  )
  const [input, setInput] = useState(initialInput)
  const [wpm, setWpm] = useState(clampTo(Number(q.get('wpm')), MORSE_WPM, clampTo(settings.morseWpm, MORSE_WPM, 20)))
  const [tone, setTone] = useState(clampTo(Number(q.get('tone')), MORSE_TONE, clampTo(settings.morseTone, MORSE_TONE, 600)))
  const [withSound, setWithSound] = useState(false)
  const { umlaut, setUmlaut } = useLetterOptions(q)
  const [sym, setSym] = useState<MorseSymbols>({
    dot: q.get('dot') || DEFAULT_SYMBOLS.dot,
    dash: q.get('dash') || DEFAULT_SYMBOLS.dash,
    letter: q.get('letter') || DEFAULT_SYMBOLS.letter,
    word: q.get('word') || DEFAULT_SYMBOLS.word,
  })
  const custom = !isDefaultSymbols(sym)
  // Aufgeklappt, wenn eigene Zeichen aus dem Link kommen; danach bestimmt die Person
  const [symOpen, setSymOpen] = useState(custom)
  // Leere Felder zählen als Standard (sonst liesse sich nichts trennen)
  const symOk = useMemo<MorseSymbols>(() => ({ dot: sym.dot || '.', dash: sym.dash || '-', letter: sym.letter || ' ', word: sym.word || ' / ' }), [sym])
  const symClash = new Set([symOk.dot, symOk.dash, symOk.letter.trim() || ' ', symOk.word.trim() || '/']).size < 4
  const text = useDeferredValue(input)

  const encoded = useMemo(() => (mode === 'toMorse' ? textToMorse(text, umlaut) : null), [mode, text, umlaut])
  const standardIn = useMemo(() => (mode === 'toText' ? fromSymbols(text, symOk) : ''), [mode, text, symOk])
  const output = mode === 'toMorse' ? withSymbols(encoded?.code ?? '', symOk) : morseToText(standardIn)
  // Ton und Licht brauchen Standard-Morse
  const code = mode === 'toMorse' ? (encoded?.code ?? '') : standardIn
  const timeline = useMemo(() => morseTimeline(code, wpm), [code, wpm])
  const seconds = timelineDuration(timeline) / 1000

  // Abspielen
  const playback = useRef<Playback | null>(null)
  const [playing, setPlaying] = useState(false)
  const [light, setLight] = useState<{ startAt: number } | null>(null)

  const stopAll = useCallback(() => {
    playback.current?.stop()
    playback.current = null
    setPlaying(false)
    setLight(null)
  }, [])
  useEffect(() => stopAll, [stopAll])

  const startSound = () => {
    playback.current?.stop()
    try {
      playback.current = playTimeline(timeline, tone, () => {
        playback.current = null
        setPlaying(false)
      })
    } catch {
      // Kein Web Audio: Licht läuft trotzdem, Ton entfällt
      playback.current = null
      return performance.now() + 300
    }
    setPlaying(true)
    return playback.current.startedAt
  }

  const onPlay = () => {
    if (playing) return stopAll()
    startSound()
  }

  const onLight = () => {
    if (withSound) {
      setLight({ startAt: startSound() })
    } else setLight({ startAt: performance.now() + 300 })
  }

  const empty = timeline.length === 0

  useHistoryRecorder({
    tool: 'morse',
    mode,
    input: text,
    output,
    params: { input: text, mode, wpm: String(wpm), tone: String(tone), umlaut, ...(custom ? symOk : {}) },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.morse')} />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={tab}
        onChange={(v) => {
          stopAll()
          setTab(v)
        }}
        options={[
          { value: 'convert', label: t('morse.tab.convert') },
          { value: 'tap', label: t('morse.tab.tap') },
          { value: 'listen', label: t('morse.tab.listen') },
        ]}
      />
      {tab === 'tap' && <MorseTap />}
      {tab === 'listen' && <MorseListen />}
      {tab === 'convert' && (
        <>
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={(m) => {
          stopAll()
          setMode(m)
        }}
        options={[
          { value: 'toMorse', label: t('morse.toMorse') },
          { value: 'toText', label: t('morse.toText') },
        ]}
      />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={mode === 'toText' ? t('common.eg', { x: '... --- ...' }) : t('io.placeholder')} />
      {mode === 'toText' && <p className="hint">{t('morse.inputHint')}</p>}
      <details className="card details morse-sym" open={symOpen} onToggle={(e) => setSymOpen(e.currentTarget.open)}>
        <summary>{t('morse.sym.title')}</summary>
        <div className="chips" role="group" aria-label={t('morse.sym.presets')}>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="chip" aria-pressed={sym.dot === p.s.dot && sym.dash === p.s.dash} onClick={() => setSym(p.s)}>
              {p.id}
            </button>
          ))}
        </div>
        <div className="morse-sym__grid">
          {(['dot', 'dash', 'letter', 'word'] as const).map((k) => (
            <label key={k} className="field">
              <span className="label">{t(`morse.sym.${k}`)}</span>
              <input
                className="text-input mono"
                value={sym[k].replace(/ /g, '␣')}
                onChange={(e) => setSym((x) => ({ ...x, [k]: e.target.value.replace(/␣/g, ' ') }))}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </label>
          ))}
        </div>
        {symClash ? (
          <p className="notice" role="alert">
            {t('morse.sym.clash')}
          </p>
        ) : (
          <p className="hint">{t('morse.sym.hint')}</p>
        )}
      </details>
      {mode === 'toMorse' && looksLikeMorse(input) && (
        <p className="notice">
          {t('morse.looksLikeMorse')}{' '}
          <button type="button" className="link-btn" onClick={() => setMode('toText')}>
            {t('morse.switchToText')}
          </button>
        </p>
      )}
      {mode === 'toMorse' && <UmlautSetting value={umlaut} onChange={setUmlaut} />}

      <OutputCard
        text={output}
        workbench={{
          input: text,
          op: mode === 'toMorse' ? 'morse-encode' : 'morse-decode',
          params: { ...(mode === 'toMorse' ? { umlaut } : {}), ...(custom ? symOk : {}) },
        }}
      />
      {encoded && encoded.unknown.length > 0 && <p className="hint">{t('morse.unknown', { x: encoded.unknown.join(' ') })}</p>}

      <section className="card stack" aria-labelledby="morse-play">
        <h2 id="morse-play" className="label">
          {t('morse.playback')}
        </h2>
        <div className="btn-row">
          <button type="button" className="btn btn--primary" onClick={onPlay} disabled={empty && !playing}>
            {playing ? <Square size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            {playing ? t('morse.stop') : t('morse.play')}
          </button>
          <button type="button" className="btn btn--secondary" onClick={onLight} disabled={empty}>
            <Lightbulb size={18} aria-hidden="true" />
            {t('morse.light')}
          </button>
        </div>
        <label className="check-row">
          <input type="checkbox" checked={withSound} onChange={(e) => setWithSound(e.target.checked)} />
          <span>
            {t('morse.light')}: {t('morse.withSound')}
          </span>
        </label>
        <Stepper label={t('morse.wpm')} value={wpm} min={MORSE_WPM.min} max={MORSE_WPM.max} onChange={setWpm} />
        <Stepper label={t('morse.tone')} value={tone} min={MORSE_TONE.min} max={MORSE_TONE.max} step={10} onChange={setTone} />
        <p className="hint">
          {empty ? t('morse.nothing') : t('morse.duration', { s: seconds.toFixed(1) })} · {t('morse.flashWarning')} {t('morse.silentHint')}
        </p>
      </section>

        </>
      )}

      {light && <MorseLight timeline={timeline} startAt={light.startAt} onClose={stopAll} />}
    </div>
  )
}
