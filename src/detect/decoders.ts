// Decoder für Kodierungen, die die Erkennung prüft. Alle liefern null, wenn die Eingabe nicht passt.
import { morseToText, looksLikeMorse } from '../converters/morse'

const textDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: true }) : null

/** Bytes → Text, nur wenn gültiges UTF-8 ohne Steuerzeichen (ausser Zeilenumbruch/Tab). */
export function bytesToText(bytes: Uint8Array): string | null {
  if (!textDecoder || bytes.length === 0) return null
  let s: string
  try {
    s = textDecoder.decode(bytes)
  } catch {
    return null
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f�]/.test(s)) return null
  return s
}

export function decodeBase64(input: string): string | null {
  const s = input.replace(/\s+/g, '')
  if (s.length < 4 || !/^[A-Za-z0-9+/\-_]+={0,2}$/.test(s)) return null
  const std = s.replace(/-/g, '+').replace(/_/g, '/')
  const padded = std.length % 4 === 0 ? std : std.length % 4 === 1 ? null : std + '='.repeat(4 - (std.length % 4))
  if (!padded) return null
  try {
    const bin = atob(padded)
    return bytesToText(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
}

export function decodeHex(input: string): string | null {
  let s = input.trim().replace(/0x/gi, '').replace(/[\s:,-]+/g, '')
  // mindestens 2 Bytes, sonst ist es eher eine einzelne Zahl
  if (s.length < 4 || s.length % 2 || !/^[0-9a-f]+$/i.test(s)) return null
  s = s.toLowerCase()
  const bytes = new Uint8Array(s.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16)
  return bytesToText(bytes)
}

export function decodeBinary(input: string): string | null {
  const s = input.replace(/[\s,]+/g, '')
  if (s.length < 8 || s.length % 8 || !/^[01]+$/.test(s)) return null
  const bytes = new Uint8Array(s.length / 8)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(s.slice(i * 8, i * 8 + 8), 2)
  return bytesToText(bytes)
}

/** Dezimale Zeichencodes (ASCII/Unicode): «72 97 108 108 111» */
export function decodeDecimalCodes(input: string): string | null {
  const parts = input.trim().split(/[\s,;]+/)
  if (parts.length < 2 || !parts.every((p) => /^\d{1,7}$/.test(p))) return null
  const codes = parts.map(Number)
  if (codes.some((c) => c < 9 || (c > 13 && c < 32) || (c >= 127 && c < 160) || c > 0x10ffff || (c >= 0xd800 && c <= 0xdfff))) return null
  return String.fromCodePoint(...codes)
}

/** A1Z26: «8-1-12-12-15 23-5-12-20» → HALLO WELT */
export function decodeA1Z26(input: string): string | null {
  const s = input.trim()
  if (!/^\d{1,2}([\s,;./-]+\d{1,2})*$/.test(s) || !/[\s,;./-]/.test(s)) return null
  // Datum wie «12.05.24» oder «1/2/25» ist kein A1Z26
  if (/^\d{1,2}([./-])\d{1,2}\1\d{2}$/.test(s)) return null
  const words = s.includes('-') ? s.split(/[\s/]+/) : s.split(/\s*\/\s*/)
  const out: string[] = []
  for (const w of words) {
    const nums = w.split(/[\s,;.-]+/).filter(Boolean).map(Number)
    if (nums.some((n) => n < 1 || n > 26)) return null
    out.push(nums.map((n) => String.fromCharCode(64 + n)).join(''))
  }
  return out.join(' ')
}

export function decodeMorse(input: string): string | null {
  if (!looksLikeMorse(input)) return null
  const t = morseToText(input)
  return t && !t.includes('#') ? t : null
}

export type NumberBase = 2 | 8 | 10 | 16

/** Einzelne Zahl in einem Zahlensystem */
export function parseNumberLiteral(input: string): { base: NumberBase; digits: number; value: bigint } | null {
  const s = input.trim().replace(/[\s_']/g, '')
  let m: RegExpExecArray | null
  if ((m = /^0x([0-9a-f]+)$/i.exec(s))) return { base: 16, digits: m[1].length, value: BigInt('0x' + m[1]) }
  if ((m = /^0b([01]+)$/i.exec(s))) return { base: 2, digits: m[1].length, value: BigInt('0b' + m[1]) }
  if ((m = /^0o([0-7]+)$/i.exec(s))) return { base: 8, digits: m[1].length, value: BigInt('0o' + m[1]) }
  if (/^[01]{4,}$/.test(s)) return { base: 2, digits: s.length, value: BigInt('0b' + s) }
  if (/^\d{1,30}$/.test(s)) return { base: 10, digits: s.length, value: BigInt(s) }
  if (/^[0-9a-f]+$/i.test(s) && /[a-f]/i.test(s) && /\d/.test(s)) return { base: 16, digits: s.length, value: BigInt('0x' + s) }
  return null
}
