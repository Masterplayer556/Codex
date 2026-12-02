import { describe, expect, it } from 'vitest'
import { bitPlane, capacity, extractText, hideText, rawLsb, StegoTooLong } from './stego'

function image(w: number, h: number, seed = 7) {
  const d = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < d.length; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    d[i] = i % 4 === 3 ? 255 : seed & 255
  }
  return d
}

describe('Bild-Steganografie', () => {
  it('versteckt und liest Text (mit Umlauten und Emoji)', () => {
    const img = image(40, 30)
    const out = hideText(img, 'Treffpunkt Zürich 🔑')
    expect(extractText(out)).toBe('Treffpunkt Zürich 🔑')
    // jedes Byte ändert sich höchstens um 1
    expect(out.every((v, i) => Math.abs(v - img[i]) <= 1)).toBe(true)
    expect(extractText(img)).toBeNull()
  })

  it('Platz und zu lange Texte', () => {
    const img = image(10, 10)
    expect(capacity(img)).toBe(30)
    expect(() => hideText(img, 'x'.repeat(31))).toThrow(StegoTooLong)
  })

  it('überspringt halbtransparente Pixel', () => {
    const img = image(20, 20)
    for (let p = 3; p < img.length; p += 8) img[p] = 128
    expect(extractText(hideText(img, 'Hallo'))).toBe('Hallo')
  })

  it('Rohdaten und Bitebene', () => {
    const img = hideText(image(20, 20), 'ABC')
    expect(rawLsb(img, 10).slice(0, 3)).toBe('CDX')
    const plane = bitPlane(img, 'r', 0)
    expect(plane[3]).toBe(255)
    expect([0, 255]).toContain(plane[0])
  })
})
