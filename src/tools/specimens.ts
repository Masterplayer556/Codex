/**
 * Kostprobe je Tool für das Inhaltsverzeichnis der Bereiche: Eingabe → Ergebnis mit den
 * Standard-Einstellungen. Fest hinterlegt, damit die Bereichsseite kein Verfahren laden muss;
 * specimens.test.ts rechnet sie mit der Werkbank nach.
 */
export interface Specimen {
  in: string
  out: string
}

export const SPECIMENS: Record<string, Specimen> = {
  caesar: { in: 'CODEX', out: 'FRGHA' },
  vigenere: { in: 'CODEX', out: 'MSBOB' },
  a1z26: { in: 'CODEX', out: '3-15-4-5-24' },
  atbash: { in: 'CODEX', out: 'XLWVC' },
  railfence: { in: 'CODEXBUCH', out: 'CXHOEBCDU' },
  playfair: { in: 'CODEX', out: 'HI LD VS' },
  enigma: { in: 'CODEX', out: 'QIJWT' },
  affine: { in: 'CODEX', out: 'SAXCT' },
  bacon: { in: 'COD', out: 'AAABA ABBBA AAABB' },
  polybius: { in: 'CODEX', out: '13 34 14 15 53' },
  columnar: { in: 'CODEXBUCH', out: 'OXCCEUDBH' },
  rot47: { in: 'CODEX', out: 'r~st)' },
  bifid: { in: 'CODEX', out: 'CAXTX' },
  trifid: { in: 'CODEX', out: 'DGNRF' },
  adfgvx: { in: 'CODEX', out: 'AFFFA GAVGX' },
  foursquare: { in: 'CODEX', out: 'AMBH WX' },
  nihilist: { in: 'CODEX', out: '38 49 68 40 68' },
  substitution: { in: 'CODEX', out: 'EGRTB' },
  wordpattern: { in: 'ABCCD', out: 'HALLO' },
  morse: { in: 'CODEX', out: '-.-. --- -.. . -..-' },
  numbers: { in: '42', out: '2A' },
  ascii: { in: 'CODEX', out: '67 79 68 69 88' },
  base64: { in: 'CODEX', out: 'Q09ERVg=' },
  url: { in: 'Größe', out: 'Gr%C3%B6%C3%9Fe' },
  roman: { in: '2026', out: 'MMXXVI' },
  units: { in: '1 km', out: '0.621 mi' },
  braille: { in: 'CODEX', out: '⠉⠕⠙⠑⠭' },
  nato: { in: 'CODEX', out: 'Charlie Oscar Delta Echo X-ray' },
  hash: { in: 'CODEX', out: '89828162…bc9127e' },
  base32: { in: 'CODEX', out: 'INHUIRKY' },
  timestamp: { in: '0', out: '1970-01-01 00:00 UTC' },
  color: { in: '#B8321A', out: 'rgb(184, 50, 26)' },
  t9: { in: 'CODEX', out: '26339' },
  coords: { in: '47.3769 8.5417', out: 'N 47° 22.614 O 008° 32.502' },
  scientific: { in: '√2', out: '1.414213562' },
  programmer: { in: '0xFF', out: '255' },
  graph: { in: 'y', out: 'sin(x)' },
  advanced: { in: 'd/dx x³', out: '3x²' },
}
