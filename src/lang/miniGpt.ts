// Mini-LLM: kleines GPT auf Zeichen-Ebene (Deutsch und Englisch), trainiert auf Wikipedia-Texten.
// Rechnet vollständig im Browser (Web Worker), ohne Server. Gewichte: public/models/minigpt.bin (int8, ~0.5 MB).
// Aufbau wie GPT-2 im Kleinen: Einbettung + Position → 4 Blöcke (LayerNorm, kausale Attention, MLP mit GELU) → Ausgabe.

interface TensorMeta {
  name: string
  shape: number[]
  offset: number
  type: 'int8' | 'f32'
  scaleOffset?: number
}

interface Meta {
  vocab: string
  unk: number
  bos: number
  V: number
  block: number
  d: number
  heads: number
  layers: number
  tensors: TensorMeta[]
}

interface Layer {
  ln1w: Float32Array
  ln1b: Float32Array
  ln2w: Float32Array
  ln2b: Float32Array
  qkvW: Float32Array
  qkvB: Float32Array
  projW: Float32Array
  projB: Float32Array
  fcW: Float32Array
  fcB: Float32Array
  outW: Float32Array
  outB: Float32Array
}

export interface MiniGpt {
  /** Log-Wahrscheinlichkeit (natürlicher Log) des Textes unter dem Modell und Anzahl bewerteter Zeichen */
  score: (text: string) => { logP: number; chars: number }
  meta: Pick<Meta, 'V' | 'block' | 'd' | 'layers'>
}

/** Gleiche Aufbereitung wie beim Training: klein, Ziffern → 0, Leerraum zusammenfassen, typografische Zeichen vereinfachen */
export function normalizeForModel(text: string): string {
  return text
    .toLowerCase()
    .replace(/ẞ/g, 'ß')
    .replace(/[0-9]/g, '0')
    .replace(/\s+/g, ' ')
    .replace(/[„“”]/g, '"')
    .replace(/[‚‘’]/g, "'")
    .replace(/[–—]/g, '-')
}

export function parseModel(buf: ArrayBuffer): MiniGpt {
  const dv = new DataView(buf)
  const headLen = dv.getUint32(0, true)
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headLen))) as Meta
  let base = 4 + headLen
  base += (4 - (base % 4)) % 4
  const get = (name: string): Float32Array => {
    const t = meta.tensors.find((x) => x.name === name)
    if (!t) throw new Error(`Gewicht fehlt: ${name}`)
    const n = t.shape.reduce((a, b) => a * b, 1)
    if (t.type === 'f32') return new Float32Array(buf.slice(base + t.offset, base + t.offset + n * 4))
    const rows = t.shape[0]
    const cols = n / rows
    const q = new Int8Array(buf, base + t.offset, n)
    const scale = new Float32Array(buf.slice(base + t.scaleOffset!, base + t.scaleOffset! + rows * 4))
    const out = new Float32Array(n)
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out[r * cols + c] = q[r * cols + c] * scale[r]
    return out
  }

  const { V, block, d: D, heads: H, layers: L } = meta
  const tok = get('tok')
  const pos = get('pos')
  const layers: Layer[] = Array.from({ length: L }, (_, i) => ({
    ln1w: get(`b${i}.ln1.w`),
    ln1b: get(`b${i}.ln1.b`),
    ln2w: get(`b${i}.ln2.w`),
    ln2b: get(`b${i}.ln2.b`),
    qkvW: get(`b${i}.qkv.w`),
    qkvB: get(`b${i}.qkv.b`),
    projW: get(`b${i}.proj.w`),
    projB: get(`b${i}.proj.b`),
    fcW: get(`b${i}.fc.w`),
    fcB: get(`b${i}.fc.b`),
    outW: get(`b${i}.out.w`),
    outB: get(`b${i}.out.b`),
  }))
  const lnfw = get('lnf.w')
  const lnfb = get('lnf.b')
  const headW = get('head.w')
  const headB = get('head.b')
  const index = new Map([...meta.vocab].map((c, i) => [c, i]))

  const layerNorm = (x: Float32Array, w: Float32Array, b: Float32Array, out: Float32Array) => {
    let mean = 0
    for (let i = 0; i < D; i++) mean += x[i]
    mean /= D
    let v = 0
    for (let i = 0; i < D; i++) v += (x[i] - mean) ** 2
    const inv = 1 / Math.sqrt(v / D + 1e-5)
    for (let i = 0; i < D; i++) out[i] = (x[i] - mean) * inv * w[i] + b[i]
  }
  /** out[r] = b[r] + Σ W[r][c] · x[c] (W hat rows × cols) */
  const linear = (W: Float32Array, b: Float32Array, x: Float32Array, rows: number, cols: number, out: Float32Array) => {
    for (let r = 0; r < rows; r++) {
      let s = b[r]
      const o = r * cols
      for (let c = 0; c < cols; c++) s += W[o + c] * x[c]
      out[r] = s
    }
  }
  const gelu = (x: number) => 0.5 * x * (1 + Math.tanh(0.7978845608028654 * (x + 0.044715 * x * x * x)))

  /** Log-Wahrscheinlichkeit einer Zeichenfolge (höchstens block − 1 Zeichen) mit Textanfang davor */
  const scoreChunk = (ids: number[]): number => {
    const T = ids.length + 1
    const seq = [meta.bos, ...ids]
    const x = Array.from({ length: T }, (_, t) => {
      const v = new Float32Array(D)
      for (let i = 0; i < D; i++) v[i] = tok[seq[t] * D + i] + pos[t * D + i]
      return v
    })
    const h = new Float32Array(D)
    const qkv = Array.from({ length: T }, () => new Float32Array(3 * D))
    const y = new Float32Array(D)
    const tmp = new Float32Array(D)
    const mlp = new Float32Array(4 * D)
    const dh = D / H
    const att = new Float32Array(T)
    for (const ly of layers) {
      for (let t = 0; t < T; t++) {
        layerNorm(x[t], ly.ln1w, ly.ln1b, h)
        linear(ly.qkvW, ly.qkvB, h, 3 * D, D, qkv[t])
      }
      for (let t = 0; t < T; t++) {
        y.fill(0)
        for (let hd = 0; hd < H; hd++) {
          const qo = hd * dh
          let max = -Infinity
          for (let s = 0; s <= t; s++) {
            let dot = 0
            for (let i = 0; i < dh; i++) dot += qkv[t][qo + i] * qkv[s][D + qo + i]
            att[s] = dot / Math.sqrt(dh)
            if (att[s] > max) max = att[s]
          }
          let sum = 0
          for (let s = 0; s <= t; s++) {
            att[s] = Math.exp(att[s] - max)
            sum += att[s]
          }
          for (let s = 0; s <= t; s++) {
            const a = att[s] / sum
            for (let i = 0; i < dh; i++) y[qo + i] += a * qkv[s][2 * D + qo + i]
          }
        }
        linear(ly.projW, ly.projB, y, D, D, tmp)
        for (let i = 0; i < D; i++) x[t][i] += tmp[i]
        layerNorm(x[t], ly.ln2w, ly.ln2b, h)
        linear(ly.fcW, ly.fcB, h, 4 * D, D, mlp)
        for (let i = 0; i < 4 * D; i++) mlp[i] = gelu(mlp[i])
        linear(ly.outW, ly.outB, mlp, D, 4 * D, tmp)
        for (let i = 0; i < D; i++) x[t][i] += tmp[i]
      }
    }
    let total = 0
    const logits = new Float32Array(V)
    for (let t = 0; t < T - 1; t++) {
      layerNorm(x[t], lnfw, lnfb, h)
      linear(headW, headB, h, V, D, logits)
      let max = -Infinity
      for (let i = 0; i < V; i++) if (logits[i] > max) max = logits[i]
      let sum = 0
      for (let i = 0; i < V; i++) sum += Math.exp(logits[i] - max)
      total += logits[seq[t + 1]] - max - Math.log(sum)
    }
    return total
  }

  return {
    meta: { V, block, d: D, layers: L },
    score(text: string) {
      const ids = [...normalizeForModel(text)].map((c) => index.get(c) ?? meta.unk)
      let logP = 0
      for (let i = 0; i < ids.length; i += block - 1) logP += scoreChunk(ids.slice(i, i + block - 1))
      return { logP, chars: ids.length }
    },
  }
}
