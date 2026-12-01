import { useMemo } from 'react'
import { parseHash } from '../../lib/router'

/** Startwerte eines Tools aus der URL (#/decoder/caesar?input=…&shift=3). Wird nur beim Öffnen gelesen. */
export function useToolQuery(): URLSearchParams {
  return useMemo(() => parseHash(window.location.hash).query, [])
}

export type CipherMode = 'encrypt' | 'decrypt' | 'crack'

export function parseMode(v: string | null, allowed: CipherMode[] = ['encrypt', 'decrypt', 'crack']): CipherMode {
  return allowed.includes(v as CipherMode) ? (v as CipherMode) : 'encrypt'
}
