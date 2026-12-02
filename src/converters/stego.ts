// Bild-Steganografie (LSB): Text im niedrigsten Bit der Farbkanäle R, G, B verstecken.
// Aufbau: «CDX» + Länge (32 Bit) + UTF-8-Bytes. Halbtransparente Pixel werden übersprungen, weil der Browser
// ihre Farbwerte beim Speichern verändert. Nur verlustfreie Formate (PNG) behalten die Nachricht.
const MAGIC = [0x43, 0x44, 0x58] // CDX
const HEADER = MAGIC.length + 4

/** Positionen der nutzbaren Kanal-Bytes (R, G, B von deckenden Pixeln) */
function* slots(data: Uint8ClampedArray): Generator<number> {
  for (let p = 0; p < data.length; p += 4) {
    if (data[p + 3] !== 255) continue
    yield p
    yield p + 1
    yield p + 2
  }
}

/** Platz für Text in Bytes */
export function capacity(data: Uint8ClampedArray): number {
  let opaque = 0
  for (let p = 3; p < data.length; p += 4) if (data[p] === 255) opaque++
  return Math.max(0, Math.floor((opaque * 3) / 8) - HEADER)
}

export class StegoTooLong extends Error {}

/** Versteckt den Text; gibt eine veränderte Kopie zurück. Zu lang → StegoTooLong */
export function hideText(data: Uint8ClampedArray, text: string): Uint8ClampedArray {
  const body = new TextEncoder().encode(text)
  if (body.length > capacity(data)) throw new StegoTooLong()
  const n = body.length
  const bytes = new Uint8Array([...MAGIC, n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255, ...body])
  const out = new Uint8ClampedArray(data)
  const it = slots(out)
  for (const byte of bytes)
    for (let b = 7; b >= 0; b--) {
      const i = it.next().value as number
      out[i] = (out[i] & 0xfe) | ((byte >> b) & 1)
    }
  return out
}

function readBytes(data: Uint8ClampedArray, count: number, it = slots(data)): Uint8Array | null {
  const out = new Uint8Array(count)
  for (let k = 0; k < count; k++) {
    let v = 0
    for (let b = 0; b < 8; b++) {
      const r = it.next()
      if (r.done) return null
      v = (v << 1) | (data[r.value] & 1)
    }
    out[k] = v
  }
  return out
}

/** Liest eine mit Codex versteckte Nachricht; keine gefunden → null */
export function extractText(data: Uint8ClampedArray): string | null {
  const it = slots(data)
  const head = readBytes(data, HEADER, it)
  if (!head || head[0] !== MAGIC[0] || head[1] !== MAGIC[1] || head[2] !== MAGIC[2]) return null
  const n = ((head[3] << 24) | (head[4] << 16) | (head[5] << 8) | head[6]) >>> 0
  if (n > capacity(data)) return null
  const body = readBytes(data, n, it)
  if (!body) return null
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(body)
  } catch {
    return null
  }
}

/** Rohdaten: die niedrigsten Bits als Zeichen (für Bilder aus anderen Programmen), nicht druckbare als «·» */
export function rawLsb(data: Uint8ClampedArray, maxBytes = 300): string {
  const total = Math.min(maxBytes, Math.floor(([...slots(data)].length || 0) / 8))
  const bytes = readBytes(data, total) ?? new Uint8Array()
  return Array.from(bytes, (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '·')).join('')
}

export type PlaneChannel = 'r' | 'g' | 'b' | 'a' | 'rgb'

/** Bitebene als Schwarz-Weiss-Bild: Bit gesetzt = weiss */
export function bitPlane(data: Uint8ClampedArray, channel: PlaneChannel, bit: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length)
  const ch = { r: 0, g: 1, b: 2, a: 3 }
  for (let p = 0; p < data.length; p += 4) {
    if (channel === 'rgb') {
      out[p] = ((data[p] >> bit) & 1) * 255
      out[p + 1] = ((data[p + 1] >> bit) & 1) * 255
      out[p + 2] = ((data[p + 2] >> bit) & 1) * 255
    } else {
      const v = ((data[p + ch[channel]] >> bit) & 1) * 255
      out[p] = out[p + 1] = out[p + 2] = v
    }
    out[p + 3] = 255
  }
  return out
}
