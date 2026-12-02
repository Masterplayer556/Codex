// Braille (Blindenschrift, Basisschrift / Grade 1) als Unicode-Zeichen ⠁⠃⠉ …
// Buchstaben a–z, deutsche Umlaute (ä ⠜, ö ⠪, ü ⠳, ß ⠮), Ziffern mit Zahlzeichen ⠼, häufige Satzzeichen.

const LETTERS = '⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵'
const EXTRA: Record<string, string> = { ä: '⠜', ö: '⠪', ü: '⠳', ß: '⠮', '.': '⠲', ',': '⠂', '?': '⠦', '!': '⠖', ';': '⠆', ':': '⠒', '-': '⠤', "'": '⠄', '(': '⠶', ')': '⠶' }
const NUM = '⠼'
/** Buchstabenzeichen: beendet den Zahlmodus, damit «3b» nicht als «32» gelesen wird */
const LETTER_SIGN = '⠰'
const DIGITS = '⠚⠁⠃⠉⠙⠑⠋⠛⠓⠊' // 0–9 = j, a–i

export function textToBraille(text: string): string {
  let out = ''
  let inNumber = false
  for (const raw of text.normalize('NFC')) {
    const ch = raw.toLowerCase()
    if (/[0-9]/.test(ch)) {
      if (!inNumber) out += NUM
      inNumber = true
      out += DIGITS[Number(ch)]
      continue
    }
    const i = ch.charCodeAt(0) - 97
    // a–j sehen aus wie Ziffern: direkt nach einer Zahl braucht es das Buchstabenzeichen
    if (inNumber && ch.length === 1 && i >= 0 && i < 10) out += LETTER_SIGN
    inNumber = false
    if (ch.length === 1 && i >= 0 && i < 26) out += LETTERS[i]
    else if (EXTRA[ch]) out += EXTRA[ch]
    else if (/\s/.test(ch)) out += ' '
    else out += ch
  }
  return out
}

export function brailleToText(braille: string): string {
  const rev = new Map<string, string>()
  ;[...LETTERS].forEach((b, i) => rev.set(b, String.fromCharCode(97 + i)))
  for (const [k, v] of Object.entries(EXTRA)) if (!rev.has(v)) rev.set(v, k)
  let out = ''
  let inNumber = false
  for (const ch of braille) {
    if (ch === NUM) {
      inNumber = true
      continue
    }
    if (ch === LETTER_SIGN) {
      inNumber = false
      continue
    }
    if (ch === ' ' || /\s/.test(ch)) {
      inNumber = false
      out += ch
      continue
    }
    if (inNumber && DIGITS.includes(ch)) {
      out += String(DIGITS.indexOf(ch))
      continue
    }
    inNumber = false
    out += rev.get(ch) ?? ch
  }
  return out
}

export const isBraille = (s: string) => /^[⠀-⣿\s]+$/.test(s.trim()) && /[⠁-⣿]/.test(s)
