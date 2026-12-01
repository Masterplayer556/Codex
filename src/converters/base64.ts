// Base64 für UTF-8-Text (Standard und URL-sicher).
export type Base64Variant = 'standard' | 'url'

export function base64Encode(text: string, variant: Base64Variant = 'standard'): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  const b64 = btoa(bin)
  return variant === 'url' ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64
}

/** Dekodiert Standard- oder URL-Base64 (Leerzeichen/Umbrüche erlaubt, Padding optional). Wirft bei ungültiger Eingabe. */
export function base64Decode(input: string): string {
  let s = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('invalid')
  s = s.replace(/=+$/, '')
  if (s.length % 4 === 1) throw new Error('invalid')
  s += '='.repeat((4 - (s.length % 4)) % 4)
  const bin = atob(s)
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}
