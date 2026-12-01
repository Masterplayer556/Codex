// Morse als Ton über Web Audio. Muss aus einer Nutzeraktion heraus gestartet werden (iOS).
import type { Segment } from './morse'

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } }

let ctx: AudioContext | null = null

/** AudioContext holen/entsperren – im Klick-Handler aufrufen. */
export function unlockAudio(): AudioContext {
  const nav = navigator as AudioSessionNavigator
  // iOS 17+: auch bei Lautlos-Schalter abspielen
  if (nav.audioSession) {
    try {
      nav.audioSession.type = 'playback'
    } catch {
      /* nicht unterstützt */
    }
  }
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export interface Playback {
  stop: () => void
  /** Startzeit in performance.now()-Millisekunden */
  startedAt: number
}

/** Spielt den Zeitplan ab; Rampen von 5 ms verhindern Knackser. */
export function playTimeline(timeline: Segment[], frequency: number, onEnd: () => void): Playback {
  const ac = unlockAudio()
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'sine'
  osc.frequency.value = frequency
  gain.gain.value = 0
  osc.connect(gain).connect(ac.destination)

  const ramp = 0.005
  const level = 0.5
  const t0 = ac.currentTime + 0.05
  let t = t0
  for (const seg of timeline) {
    const d = seg.ms / 1000
    if (seg.on) {
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(level, t + ramp)
      gain.gain.setValueAtTime(level, t + d - ramp)
      gain.gain.linearRampToValueAtTime(0, t + d)
    }
    t += d
  }
  osc.start(t0)
  osc.stop(t + 0.05)
  let done = false
  const finish = () => {
    if (done) return
    done = true
    osc.disconnect()
    gain.disconnect()
    onEnd()
  }
  osc.onended = finish
  return {
    startedAt: performance.now() + 50,
    stop: () => {
      try {
        gain.gain.cancelScheduledValues(ac.currentTime)
        gain.gain.setValueAtTime(0, ac.currentTime)
        osc.stop()
      } catch {
        /* schon gestoppt */
      }
      finish()
    },
  }
}
