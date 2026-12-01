// AudioWorklet: misst die Tonstärke (Goertzel) in Blöcken von 512 Samples und meldet sie an die Seite.
// Läuft im Audio-Thread, die Oberfläche bleibt dadurch flüssig.
import { goertzel, SCAN_FREQS } from './goertzel'

interface WorkletScope {
  AudioWorkletProcessor: new () => { port: MessagePort }
  registerProcessor: (name: string, ctor: unknown) => void
  sampleRate: number
  currentTime: number
}
const scope = globalThis as unknown as WorkletScope

const BLOCK = 512

class ToneProcessor extends scope.AudioWorkletProcessor {
  private buf = new Float32Array(BLOCK)
  private n = 0
  private freqs: number[] = SCAN_FREQS

  constructor() {
    super()
    this.port.onmessage = (e: MessageEvent<{ freqs?: number[] }>) => {
      if (e.data.freqs?.length) this.freqs = e.data.freqs
    }
  }

  process(inputs: Float32Array[][]): boolean {
    const ch = inputs[0]?.[0]
    if (!ch) return true
    for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i]
      if (this.n === BLOCK) {
        const levels = this.freqs.map((f) => goertzel(this.buf, scope.sampleRate, f))
        this.port.postMessage({ t: scope.currentTime, levels, freqs: this.freqs })
        this.n = 0
      }
    }
    return true
  }
}

scope.registerProcessor('codex-tone', ToneProcessor)
