import { Lightbulb, Play, Square } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { looksLikeMorse, morseTimeline, morseToText, textToMorse, timelineDuration } from '../../converters/morse'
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

type Mode = 'toMorse' | 'toText'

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
  const [wpm, setWpm] = useState(Number(q.get('wpm')) || settings.morseWpm)
  const [tone, setTone] = useState(Number(q.get('tone')) || settings.morseTone)
  const [withSound, setWithSound] = useState(false)
  const { umlaut, setUmlaut } = useLetterOptions(q)
  const text = useDeferredValue(input)

  const encoded = useMemo(() => (mode === 'toMorse' ? textToMorse(text, umlaut) : null), [mode, text, umlaut])
  const output = mode === 'toMorse' ? (encoded?.code ?? '') : morseToText(text)
  const code = mode === 'toMorse' ? output : text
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
    params: { input: text, mode, wpm: String(wpm), tone: String(tone), umlaut },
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
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={mode === 'toText' ? '... --- ...' : t('io.placeholder')} />
      {mode === 'toText' && <p className="hint">{t('morse.inputHint')}</p>}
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
        workbench={{ input: text, op: mode === 'toMorse' ? 'morse-encode' : 'morse-decode', params: mode === 'toMorse' ? { umlaut } : {} }}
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
        <Stepper label={t('morse.wpm')} value={wpm} min={5} max={40} onChange={setWpm} />
        <Stepper label={t('morse.tone')} value={tone} min={300} max={1200} step={10} onChange={setTone} />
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
