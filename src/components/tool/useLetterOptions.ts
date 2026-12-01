import { useState } from 'react'
import { validateAlphabet, type UmlautMode } from '../../ciphers/alphabet'
import { useSettings } from '../../settings/useSettings'

/** Umlautmodus und eigenes Alphabet: Startwert aus URL, sonst aus den Einstellungen. */
export function useLetterOptions(q: URLSearchParams) {
  const { settings } = useSettings()
  const qU = q.get('umlaut')
  const [umlaut, setUmlaut] = useState<UmlautMode>(qU === 'with' || qU === 'without' ? qU : settings.umlautMode)
  const qA = q.get('alphabet') ?? ''
  const [alphabet, setAlphabet] = useState(qA && !validateAlphabet(qA) ? qA : '')
  return { umlaut, setUmlaut, alphabet, setAlphabet }
}
