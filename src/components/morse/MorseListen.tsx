import { FileAudio, Mic, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import workletUrl from '../../converters/tone.worklet.ts?worker&url'
import { ToneGate } from '../../converters/goertzel'
import { MorseKeyer } from '../../converters/keyer'
import { unitMs } from '../../converters/morse'
import { useT } from '../../i18n/useT'
import { useSettings } from '../../settings/useSettings'
import { decodeAudioMono } from '../../lib/audioFile'
import { computeWith } from '../../workers/client'
import type { MorseFileResult } from '../../converters/morseFile'
import { Segmented } from '../Segmented'
import { OutputCard } from '../tool/OutputCard'
import { Stepper } from '../tool/Stepper'

interface Session {
  ctx: AudioContext
  stream: MediaStream
  node: AudioWorkletNode
}

type Status = 'idle' | 'starting' | 'listening' | 'denied' | 'unsupported'
type FileState = { status: 'idle' | 'working' | 'error' | 'none' } | { status: 'done'; r: MorseFileResult; name: string }

/** Ein/Aus-Verlauf der gefundenen Frequenz als Streifen */
function EnvelopeStrip({ r }: { r: MorseFileResult }) {
  const n = r.envelope.length
  return (
    <svg className="morse-env" viewBox={`0 0 ${n} 40`} preserveAspectRatio="none" aria-hidden="true">
      {r.envelope.map((v, i) => (
        <rect key={i} x={i} width={1} y={40 - Math.max(1, v * 36)} height={Math.max(1, v * 36)} className={r.on[i] ? 'is-on' : undefined} />
      ))}
    </svg>
  )
}

/** Morse in einer Audiodatei finden (Musik, Aufnahme, Video-Ton) */
function MorseFromFile() {
  const t = useT()
  const [state, setState] = useState<FileState>({ status: 'idle' })
  const ref = useRef<HTMLInputElement>(null)
  const onFile = async (file: File | undefined) => {
    if (!file) return
    setState({ status: 'working' })
    try {
      // höchstens 10 Minuten; Puffer übertragen statt kopieren (sonst doppelter Speicher)
      const all = await decodeAudioMono(file, 22050)
      const samples = all.length > 22050 * 600 ? all.slice(0, 22050 * 600) : all
      const r = await computeWith({ transfer: [samples.buffer] }, 'morseFile', samples, 22050)
      setState(r ? { status: 'done', r, name: file.name } : { status: 'none' })
    } catch {
      setState({ status: 'error' })
    }
  }
  return (
    <section className="card stack" aria-labelledby="morse-file">
      <h2 id="morse-file" className="label">
        {t('listen.file')}
      </h2>
      <p className="hint">{t('listen.fileHint')}</p>
      <button type="button" className="btn btn--secondary" onClick={() => ref.current?.click()} disabled={state.status === 'working'}>
        <FileAudio size={18} aria-hidden="true" />
        {t('listen.filePick')}
      </button>
      <input
        ref={ref}
        type="file"
        accept="audio/*,video/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void onFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {state.status === 'working' && <p className="hint scanning">{t('listen.fileWorking')}</p>}
      {state.status === 'error' && <p className="notice">{t('listen.fileError')}</p>}
      {state.status === 'none' && <p className="notice">{t('listen.fileNone')}</p>}
      {state.status === 'done' && (
        <>
          <figure className="display morse-env-wrap">
            <figcaption className="dtag">
              {t('listen.fileFound', { f: state.r.freq, w: state.r.wpm, p: Math.round(state.r.confidence * 100) })}
            </figcaption>
            <EnvelopeStrip r={state.r} />
          </figure>
          {state.r.confidence < 0.5 && <p className="notice">{t('listen.fileUnsure')}</p>}
          <p className="mono morse-code-line">{state.r.code}</p>
          <OutputCard text={state.r.text} workbench={{ input: state.r.code, op: 'morse-decode' }} />
        </>
      )}
    </section>
  )
}

/** Morse über das Mikrofon erkennen (Goertzel im AudioWorklet, Schwelle mit Hysterese, adaptiver Keyer). */
export function MorseListen() {
  const t = useT()
  const { settings } = useSettings()
  const [status, setStatus] = useState<Status>('idle')
  const [freqMode, setFreqMode] = useState<'auto' | 'manual'>('auto')
  const [freq, setFreq] = useState(settings.morseTone)
  const [view, setView] = useState({ text: '', code: '', level: 0, on: false, freq: 0 })
  const session = useRef<Session | null>(null)
  const keyer = useRef(new MorseKeyer(unitMs(settings.morseWpm)))

  const stop = () => {
    const s = session.current
    session.current = null
    if (s) {
      s.node.port.onmessage = null
      s.stream.getTracks().forEach((tr) => tr.stop())
      void s.ctx.close()
    }
    setStatus((st) => (st === 'listening' || st === 'starting' ? 'idle' : st))
  }
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      stop()
    }
  }, [])

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') return setStatus('unsupported')
    setStatus('starting')
    const ctx = new AudioContext()
    let stream: MediaStream | null = null
    // Seite während des Starts verlassen (z. B. während der Berechtigungsfrage): alles wieder freigeben
    const abandon = () => {
      stream?.getTracks().forEach((tr) => tr.stop())
      void ctx.close()
    }
    try {
      await ctx.audioWorklet.addModule(workletUrl)
      if (!mounted.current) return abandon()
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      if (!mounted.current) return abandon()
      const src = ctx.createMediaStreamSource(stream)
      const node = new AudioWorkletNode(ctx, 'codex-tone')
      const mute = ctx.createGain()
      mute.gain.value = 0
      src.connect(node).connect(mute).connect(ctx.destination)
      if (freqMode === 'manual') node.port.postMessage({ freqs: [freq] })
      session.current = { ctx, stream, node }

      // ca. 300 ms Einlaufzeit (Blöcke à 512 Samples)
      const gate = new ToneGate(Math.round((0.3 * ctx.sampleRate) / 512))
      let score: number[] = []
      let raf = 0
      let latest = { level: 0, freq: 0 }
      node.port.onmessage = (e: MessageEvent<{ t: number; levels: number[]; freqs: number[] }>) => {
        const { t: time, levels, freqs } = e.data
        // Automatisch: stärkste Frequenz über die letzten Sekunden (Spitzenwert mit langsamem Abfall)
        score = levels.map((l, i) => Math.max((score[i] ?? 0) * 0.995, l))
        const idx = score.indexOf(Math.max(...score))
        const level = levels[idx]
        const ms = time * 1000
        if (gate.push(level)) {
          if (gate.on) keyer.current.down(ms)
          else keyer.current.up(ms)
        }
        keyer.current.tick(ms)
        latest = { level, freq: freqs[idx] }
        if (!raf) {
          raf = requestAnimationFrame(() => {
            raf = 0
            const s = keyer.current.state()
            setView({ text: keyer.current.text(), code: [s.code, s.current].filter(Boolean).join(' '), level: latest.level, on: gate.on, freq: latest.freq })
          })
        }
      }
      setStatus('listening')
    } catch (err) {
      // auch das Mikrofon freigeben, falls es schon offen war
      stream?.getTracks().forEach((tr) => tr.stop())
      void ctx.close()
      setStatus((err as Error).name === 'NotAllowedError' ? 'denied' : 'unsupported')
    }
  }

  const meter = Math.min(1, view.level * 8)

  return (
    <div className="stack">
      <p className="hint">{t('listen.hint')}</p>
      <Segmented
        label={t('listen.freq')}
        value={freqMode}
        onChange={(m) => {
          setFreqMode(m)
          session.current?.node.port.postMessage({ freqs: m === 'manual' ? [freq] : undefined })
        }}
        options={[
          { value: 'auto', label: t('listen.auto') },
          { value: 'manual', label: t('listen.manual') },
        ]}
      />
      {freqMode === 'manual' && (
        <Stepper
          label={t('morse.tone')}
          value={freq}
          min={300}
          max={1200}
          step={10}
          onChange={(f) => {
            setFreq(f)
            session.current?.node.port.postMessage({ freqs: [f] })
          }}
        />
      )}
      {status === 'listening' ? (
        <button type="button" className="btn btn--primary" onClick={stop}>
          <Square size={18} aria-hidden="true" />
          {t('listen.stop')}
        </button>
      ) : (
        <button type="button" className="btn btn--primary" onClick={() => void start()} disabled={status === 'starting'}>
          <Mic size={18} aria-hidden="true" />
          {t('listen.start')}
        </button>
      )}
      {status === 'denied' && <p className="notice">{t('listen.denied')}</p>}
      {status === 'unsupported' && <p className="notice">{t('listen.unsupported')}</p>}
      {status === 'listening' && (
        <div className="listen-meter" role="meter" aria-label={t('listen.level')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(meter * 100)}>
          <div className={`listen-meter__bar${view.on ? ' listen-meter__bar--on' : ''}`} style={{ transform: `scaleX(${meter})` }} />
          <span className="listen-meter__label">
            {view.on ? t('listen.tone') : t('listen.silence')}
            {view.freq ? ` · ${t('listen.detected', { n: view.freq })}` : ''}
          </span>
        </div>
      )}
      <p className="mono morse-code-line">{view.code}</p>
      <OutputCard text={view.text} workbench={{ input: view.code, op: 'morse-decode' }} />
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => {
          keyer.current.reset()
          setView((v) => ({ ...v, text: '', code: '' }))
        }}
      >
        {t('tap.clear')}
      </button>
      <MorseFromFile />
    </div>
  )
}
