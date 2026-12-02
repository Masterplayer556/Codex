// ROT47 (alle sichtbaren ASCII-Zeichen ! … ~ um 47 drehen), ROT18 (ROT13 + Ziffern ROT5) und ROT5 (nur Ziffern).
// Alle drei sind ihre eigene Umkehrung: zweimal anwenden ergibt wieder den Text.
export type RotVariant = 'rot47' | 'rot18' | 'rot5'

export function rot(text: string, v: RotVariant = 'rot47'): string {
  let out = ''
  for (const ch of text) {
    const c = ch.charCodeAt(0)
    if (v === 'rot47' && c >= 33 && c <= 126) out += String.fromCharCode(33 + ((c - 33 + 47) % 94))
    else if (v !== 'rot47' && c >= 48 && c <= 57) out += String.fromCharCode(48 + ((c - 48 + 5) % 10))
    else if (v === 'rot18' && c >= 65 && c <= 90) out += String.fromCharCode(65 + ((c - 65 + 13) % 26))
    else if (v === 'rot18' && c >= 97 && c <= 122) out += String.fromCharCode(97 + ((c - 97 + 13) % 26))
    else out += ch
  }
  return out
}
