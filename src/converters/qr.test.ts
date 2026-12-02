import jsQR from 'jsqr'
import { encode } from 'uqr'
import { describe, expect, it } from 'vitest'

describe('QR-Code', () => {
  it('erstellter Code lässt sich wieder lesen', () => {
    const text = 'https://masterplayer556.github.io/Codex/ – Treffpunkt 8 Uhr'
    const qr = encode(text, { ecc: 'M', border: 2 })
    const scale = 4
    const size = qr.size * scale
    const data = new Uint8ClampedArray(size * size * 4)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const v = qr.data[Math.floor(y / scale)][Math.floor(x / scale)] ? 0 : 255
        const i = (y * size + x) * 4
        data[i] = data[i + 1] = data[i + 2] = v
        data[i + 3] = 255
      }
    expect(jsQR(data, size, size)?.data).toBe(text)
  })
})
