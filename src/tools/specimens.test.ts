import { describe, expect, it } from 'vitest'
import { OPS } from '../workbench/ops'
import { TOOLS } from './registry'
import { SPECIMENS } from './specimens'

/** Tool → Werkbank-Schritt, mit dem die Kostprobe nachgerechnet wird */
const CHECK: Record<string, [op: string, params?: Record<string, string>]> = {
  caesar: ['caesar-encrypt'],
  vigenere: ['vigenere-encrypt', { key: 'KEY' }],
  a1z26: ['a1z26-encode'],
  atbash: ['atbash'],
  railfence: ['railfence-encrypt'],
  playfair: ['playfair-encrypt', { key: 'KEY' }],
  enigma: ['enigma'],
  affine: ['affine-encrypt'],
  bacon: ['bacon-encode'],
  polybius: ['polybius-encode'],
  columnar: ['columnar-encrypt', { key: 'KEY' }],
  rot47: ['rot47'],
  bifid: ['bifid-encrypt'],
  trifid: ['trifid-encrypt'],
  adfgvx: ['adfgvx-encrypt'],
  foursquare: ['foursquare-encrypt', { key1: 'KEY', key2: 'BUCH' }],
  nihilist: ['nihilist-encrypt', { key: 'KEY' }],
  substitution: ['substitution-encrypt', { key: 'QWERTYUIOPASDFGHJKLZXCVBNM' }],
  morse: ['morse-encode'],
  numbers: ['numbers-convert'],
  ascii: ['codes-encode'],
  base64: ['base64-encode'],
  url: ['url-encode'],
  roman: ['roman-encode'],
  braille: ['braille-encode'],
  nato: ['nato-encode'],
  base32: ['base32-encode'],
  color: ['color-convert', { format: 'rgb' }],
  t9: ['t9-encode'],
  coords: ['coords-convert'],
}

const run = (op: string, input: string, p: Record<string, string> = {}) => {
  const def = OPS.find((o) => o.id === op)!
  return def.run(input, { ...def.defaults, ...p })
}

describe('Kostproben im Inhaltsverzeichnis', () => {
  it.each(Object.entries(CHECK))('%s stimmt mit der Werkbank überein', (tool, [op, params]) => {
    const s = SPECIMENS[tool]
    expect(run(op, s.in, params)).toBe(s.out)
  })

  it('Hash und Einheiten sind gekürzt, aber richtig', () => {
    const h = run('hash', 'CODEX')
    expect(SPECIMENS.hash.out).toBe(`${h.slice(0, 8)}…${h.slice(-7)}`)
    expect(run('units-convert', '1', { from: 'km', to: 'mi' }).startsWith('0.621')).toBe(true)
  })

  it('gehört nur zu bestehenden Tools', () => {
    const ids = new Set(TOOLS.map((t) => t.id))
    for (const id of Object.keys(SPECIMENS)) expect(ids.has(id)).toBe(true)
  })
})
