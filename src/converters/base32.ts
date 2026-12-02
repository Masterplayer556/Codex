// Base32 nach RFC 4648 (A–Z, 2–7, «=» als Auffüllung), Text als UTF-8.
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bits = 0
  let value = 0
  let out = ''
  for (const b of bytes) {
    value = (value << 8) | b
    bits += 8
    while (bits >= 5) {
      out += ALPHA[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHA[(value << (5 - bits)) & 31]
  while (out.length % 8) out += '='
  return out
}

/** Wirft bei ungültiger Eingabe */
export function base32Decode(input: string): string {
  const s = input.replace(/\s/g, '').toUpperCase().replace(/=+$/, '')
  if (!/^[A-Z2-7]*$/.test(s)) throw new Error('base32')
  // gültige Längen (ohne Füllzeichen) sind 0, 2, 4, 5 oder 7 mod 8; sonst fehlt ein Teil
  if ([1, 3, 6].includes(s.length % 8)) throw new Error('base32')
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const c of s) {
    value = (value << 5) | ALPHA.indexOf(c)
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(out))
}
