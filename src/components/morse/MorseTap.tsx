import { useCallback, useEffect, useRef, useState } from 'react'
import { MorseKeyer, type KeyerState } from '../../converters/keyer'
import { unitMs } from '../../converters/morse'
import { unlockAudio } from '../../converters/morseAudio'
import { useT } from '../../i18n/useT'
import { useSettings } from '../../settings/useSettings'
import { OutputCard } from '../tool/OutputCard'

/** Morse tippen: eine grosse Taste, kurz/lang wird am Timing erkannt. */
export function MorseTap() {
  const t = useT()
  const { settings } = useSettings()
  // Starttempo höchstens 15 WPM: Tippen ist meist langsamer als Abspielen
  const startDot = unitMs(Math.min(settings.morseWpm, 15))
  const keyer = useRef(new MorseKeyer(startDot))
  const [state, setState] = useState<{ s: KeyerState; text: string }>(() => ({ s: { code: '', current: '', dotMs: startDot }, text: '' }))
  const [pressed, setPressed] = useState(false)
  const [sound, setSound] = useState(true)
  const tone = useRef<{ osc: OscillatorNode; gain: GainNode } | null>(null)

  const refresh = useCallback(() => setState({ s: keyer.current.state(), text: keyer.current.text() }), [])

  // Buchstaben- und Wortpausen abschliessen
  useEffect(() => {
    const id = setInterval(() => {
      const before = JSON.stringify(keyer.current.state())
      keyer.current.tick(performance.now())
      if (JSON.stringify(keyer.current.state()) !== before) refresh()
    }, 40)
    return () => clearInterval(id)
  }, [refresh])

  const startTone = () => {
    if (!sound || typeof AudioContext === 'undefined') return
    try {
      const ac = unlockAudio()
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.frequency.value = settings.morseTone
      gain.gain.setValueAtTime(0, ac.currentTime)
      gain.gain.linearRampToValueAtTime(0.4, ac.currentTime + 0.005)
      osc.connect(gain).connect(ac.destination)
      osc.start()
      tone.current = { osc, gain }
    } catch {
      // Ohne Audio einfach ohne Ton weitertippen
      tone.current = null
    }
  }
  const stopTone = () => {
    const tn = tone.current
    if (!tn) return
    const ac = tn.osc.context
    tn.gain.gain.cancelScheduledValues(ac.currentTime)
    tn.gain.gain.setValueAtTime(tn.gain.gain.value, ac.currentTime)
    tn.gain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.005)
    tn.osc.stop(ac.currentTime + 0.01)
    tone.current = null
  }

  const down = () => {
    if (pressed) return
    setPressed(true)
    keyer.current.down(performance.now())
    startTone()
  }
  const up = () => {
    if (!pressed) return
    setPressed(false)
    keyer.current.up(performance.now())
    stopTone()
    refresh()
  }

  const wpm = Math.round(1200 / state.s.dotMs)

  return (
    <div className="stack">
      <p className="hint">{t('tap.hint')}</p>
      <button
        type="button"
        className={`morse-key${pressed ? ' morse-key--down' : ''}`}
        aria-label={t('tap.key')}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          down()
        }}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault()
            down()
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            up()
          }
        }}
      >
        <span className="morse-key__code mono">{state.s.current || '·−'}</span>
      </button>
      <p className="mono morse-code-line" aria-label="Morse">
        {state.s.code} {state.s.current && <span className="muted">{state.s.current}</span>}
      </p>
      <OutputCard text={state.text} workbench={{ input: state.s.code, op: 'morse-decode' }} />
      <div className="btn-row">
        <label className="check-row">
          <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
          <span>{t('tap.sound')}</span>
        </label>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => {
            keyer.current.reset()
            refresh()
          }}
        >
          {t('tap.clear')}
        </button>
      </div>
      <p className="hint">{t('tap.speed', { n: wpm })}</p>
    </div>
  )
}
