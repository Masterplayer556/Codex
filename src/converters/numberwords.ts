// Zahlwörter: Zahlen ↔ Wörter auf Deutsch (Schweizer Schreibweise «dreissig», «ß» wird beim Lesen erkannt) und Englisch.
// Bereich bis 999 999 999 999 (Milliarden bzw. billion), auch negativ.
export type NumLang = 'de' | 'en'

const DE_UNITS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
const DE_TENS = ['', '', 'zwanzig', 'dreissig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig']
const EN_UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

export const MAX_NUMBER = 999_999_999_999

function de99(n: number, end: boolean): string {
  if (n < 20) return n === 1 && !end ? 'ein' : DE_UNITS[n]
  const u = n % 10
  const t = DE_TENS[Math.floor(n / 10)]
  return u ? `${u === 1 ? 'ein' : DE_UNITS[u]}und${t}` : t
}

function de999(n: number, end: boolean): string {
  const h = Math.floor(n / 100)
  const r = n % 100
  return (h ? `${h === 1 ? 'ein' : DE_UNITS[h]}hundert` : '') + (r ? de99(r, end) : '')
}

/** Zahl → deutsches Zahlwort */
export function numberToGerman(n: number): string {
  if (!Number.isInteger(n) || Math.abs(n) > MAX_NUMBER) return String(n)
  if (n < 0) return `minus ${numberToGerman(-n)}`
  if (n === 0) return 'null'
  const parts: string[] = []
  const bil = Math.floor(n / 1e9)
  const mil = Math.floor(n / 1e6) % 1000
  const rest = n % 1e6
  if (bil) parts.push(bil === 1 ? 'eine Milliarde' : `${de999or(bil)} Milliarden`)
  if (mil) parts.push(mil === 1 ? 'eine Million' : `${de999or(mil)} Millionen`)
  if (rest) {
    const th = Math.floor(rest / 1000)
    const r = rest % 1000
    parts.push((th ? `${th === 1 ? 'ein' : de999(th, false)}tausend` : '') + (r ? de999(r, true) : ''))
  }
  return parts.join(' ')
}
const de999or = (n: number) => de999(n, true)

function en999(n: number): string {
  const h = Math.floor(n / 100)
  const r = n % 100
  const parts: string[] = []
  if (h) parts.push(`${EN_UNITS[h]} hundred`)
  if (r) parts.push(r < 20 ? EN_UNITS[r] : EN_TENS[Math.floor(r / 10)] + (r % 10 ? `-${EN_UNITS[r % 10]}` : ''))
  return parts.join(' ')
}

/** Zahl → englisches Zahlwort (ohne «and») */
export function numberToEnglish(n: number): string {
  if (!Number.isInteger(n) || Math.abs(n) > MAX_NUMBER) return String(n)
  if (n < 0) return `minus ${numberToEnglish(-n)}`
  if (n === 0) return 'zero'
  const scales: [number, string][] = [
    [1e9, 'billion'],
    [1e6, 'million'],
    [1e3, 'thousand'],
    [1, ''],
  ]
  const parts: string[] = []
  for (const [s, name] of scales) {
    const v = Math.floor(n / s) % 1000
    if (v) parts.push(en999(v) + (name ? ` ${name}` : ''))
  }
  return parts.join(' ')
}

// ---------------------------------------------------------------- Lesen

const deUnit = (s: string): number | null => {
  if (s === 'ein' || s === 'eine' || s === 'eins') return 1
  const i = DE_UNITS.indexOf(s)
  return i >= 0 ? i : null
}

function deBelow100(s: string): number | null {
  if (!s) return 0
  const u = deUnit(s)
  if (u !== null) return u
  const t = DE_TENS.indexOf(s)
  if (t >= 2) return t * 10
  const m = s.match(/^(.+?)und(.+)$/)
  if (m) {
    const a = deUnit(m[1])
    const b = DE_TENS.indexOf(m[2])
    if (a !== null && a >= 1 && a <= 9 && b >= 2) return b * 10 + a
  }
  return null
}

function deBelow1000(s: string): number | null {
  const i = s.indexOf('hundert')
  if (i < 0) return deBelow100(s)
  const h = s.slice(0, i) ? deUnit(s.slice(0, i)) : 1
  const r = deBelow100(s.slice(i + 7))
  return h !== null && h >= 1 && h <= 9 && r !== null ? h * 100 + r : null
}

function deBelowMillion(s: string): number | null {
  const i = s.indexOf('tausend')
  if (i < 0) return deBelow1000(s)
  const th = s.slice(0, i) ? deBelow1000(s.slice(0, i)) : 1
  const r = deBelow1000(s.slice(i + 7))
  return th !== null && th >= 1 && r !== null ? th * 1000 + r : null
}

/** Deutsches Zahlwort → Zahl (Leerzeichen und Bindestriche egal). Ungültig → null */
export function germanToNumber(input: string): number | null {
  let s = input.toLowerCase().replace(/ß/g, 'ss').replace(/[\s-]+/g, '')
  if (!s) return null
  let sign = 1
  if (s.startsWith('minus')) {
    sign = -1
    s = s.slice(5)
  }
  if (s === 'null') return 0
  const v = deFull(s)
  return v === null ? null : sign * v
}

/** Mit Million/Milliarde; «Milliarde(n)» und «Million(en)» stehen ohne Leerzeichen mitten im Wort, darum beide Endungen probieren */
function deFull(s: string): number | null {
  for (const [word, mult, ends] of [
    ['milliarde', 1e9, ['n', '']],
    ['million', 1e6, ['en', '']],
  ] as const) {
    const i = s.indexOf(word)
    if (i < 0) continue
    const v = i ? deBelow1000(s.slice(0, i)) : 1
    if (v === null || v < 1) return null
    const after = s.slice(i + word.length)
    for (const e of ends) {
      if (!after.startsWith(e)) continue
      const rest = after.slice(e.length)
      const r = rest ? deFull(rest) : 0
      if (r !== null) return v * mult + r
    }
    return null
  }
  return s ? deBelowMillion(s) : null
}

const EN_SMALL: Record<string, number> = Object.fromEntries([...EN_UNITS.map((w, i) => [w, i]), ...EN_TENS.slice(2).map((w, i) => [w, (i + 2) * 10])])
const EN_SCALE: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 }

/** Englisches Zahlwort → Zahl («and» und Bindestriche erlaubt). Ungültig → null */
export function englishToNumber(input: string): number | null {
  const words = input.toLowerCase().replace(/-/g, ' ').split(/\s+/).filter((w) => w && w !== 'and')
  if (!words.length) return null
  let sign = 1
  if (words[0] === 'minus' || words[0] === 'negative') {
    sign = -1
    words.shift()
  }
  // Grammatik prüfen: «one two» oder «thousand thousand» sind keine Zahl
  if (words.length === 1 && words[0] === 'zero') return 0
  let total = 0
  let cur = 0
  let any = false
  let last: 'none' | 'unit' | 'teen' | 'tens' | 'hundred' | 'scale' = 'none'
  let lastScale = Infinity
  for (const w of words) {
    if (w === 'zero') return null
    if (w in EN_SMALL) {
      const v = EN_SMALL[w]
      const kind = v < 10 ? 'unit' : v < 20 ? 'teen' : 'tens'
      if (last === 'tens' ? kind !== 'unit' : last !== 'none' && last !== 'hundred' && last !== 'scale') return null
      cur += v
      last = kind
      any = true
    } else if (w === 'hundred') {
      if (last !== 'none' && last !== 'unit' && last !== 'teen') return null
      cur = (cur || 1) * 100
      last = 'hundred'
      any = true
    } else if (w in EN_SCALE) {
      const sc = EN_SCALE[w]
      if (sc >= lastScale || last === 'scale') return null
      total += (cur || 1) * sc
      cur = 0
      lastScale = sc
      last = 'scale'
      any = true
    } else return null
  }
  return any ? sign * (total + cur) : null
}

/** Alle Zahlen im Text durch Wörter ersetzen */
export function digitsToWords(text: string, lang: NumLang): string {
  // Minus nur am Anfang oder nach Leerraum/Satzzeichen (nicht in 2026-12-02 oder 044-123)
  return text.replace(/(?<![\p{L}\p{N}])-?\d+/gu, (m) => {
    const n = Number(m)
    if (Math.abs(n) > MAX_NUMBER) return m
    return lang === 'de' ? numberToGerman(n) : numberToEnglish(n)
  })
}

const DE_WORD = /^(minus|null|eins?|eine|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|.*(zehn|zig|ssig|ßig|hundert|tausend|hundert\w*|tausend\w*|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|elf|zwölf)|milliarden?|million(en)?)$/i
const EN_WORD = new RegExp(`^(minus|and|hundred|${[...Object.keys(EN_SMALL), ...Object.keys(EN_SCALE)].join('|')})$`, 'i')

/**
 * Zahlwörter im Text durch Ziffern ersetzen. Mehrere Wörter hintereinander («zwei Millionen dreihunderttausend»,
 * «one hundred and five») werden zusammen gelesen. Einzelnes «ein/eine» (Artikel) bleibt stehen.
 */
export function wordsToDigits(text: string, lang: NumLang): string {
  const parse = lang === 'de' ? germanToNumber : englishToNumber
  const isWord = (w: string) => (lang === 'de' ? DE_WORD.test(w) || /^(ein|eine)$/i.test(w) : EN_WORD.test(w))
  const tokens = text.split(/(\s+|[.,;:!?()"«»]+)/)
  const out: string[] = []
  let i = 0
  while (i < tokens.length) {
    const tok = tokens[i]
    if (!tok || !isWord(tok.replace(/-/g, '')) || /^\s*$/.test(tok)) {
      out.push(tok)
      i++
      continue
    }
    // längste Folge von Zahlwörtern (getrennt durch Leerzeichen), die als Ganzes eine Zahl ergibt
    let j = i
    const run: number[] = []
    while (j < tokens.length && tokens[j] && isWord(tokens[j].replace(/-/g, ''))) {
      run.push(j)
      if (tokens[j + 1] !== undefined && /^\s+$/.test(tokens[j + 1]) && tokens[j + 2] && isWord(tokens[j + 2].replace(/-/g, ''))) j += 2
      else break
    }
    let done = false
    for (let k = run.length; k >= 1; k--) {
      const words = run.slice(0, k).map((x) => tokens[x])
      const last = words[words.length - 1]
      if (/^(and|minus)$/i.test(last)) continue
      if (k === 1 && /^(ein|eine)$/i.test(words[0])) break
      const v = parse(words.join(' '))
      if (v !== null) {
        out.push(String(v))
        i = run[k - 1] + 1
        done = true
        break
      }
    }
    if (!done) {
      out.push(tok)
      i++
    }
  }
  return out.join('')
}
