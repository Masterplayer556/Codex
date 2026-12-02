// Spaltentransposition: Text zeilenweise unter das Schlüsselwort schreiben, Spalten in alphabetischer Reihenfolge der
// Schlüsselbuchstaben auslesen (gleiche Buchstaben von links nach rechts). Letzte Zeile darf unvollständig sein.

/** Lesereihenfolge der Spalten zum Schlüsselwort */
export function columnOrder(key: string): number[] {
  const k = [...key.normalize('NFC').toUpperCase()].filter((c) => /\p{L}|\d/u.test(c))
  return k
    .map((c, i) => ({ c, i }))
    .sort((a, b) => a.c.localeCompare(b.c, 'de') || a.i - b.i)
    .map((x) => x.i)
}

const prep = (text: string, removeSpaces: boolean) => {
  const t = [...text.normalize('NFC')]
  return removeSpaces ? t.filter((c) => !/\s/.test(c)) : t
}

export function columnarEncrypt(text: string, key: string, removeSpaces = false): string {
  const order = columnOrder(key)
  const n = order.length
  const chars = prep(text, removeSpaces)
  if (n < 2) return chars.join('')
  return order.map((col) => chars.filter((_, i) => i % n === col).join('')).join('')
}

export function columnarDecrypt(text: string, key: string, removeSpaces = false): string {
  const order = columnOrder(key)
  const n = order.length
  const chars = prep(text, removeSpaces)
  if (n < 2) return chars.join('')
  const len = chars.length
  const full = Math.floor(len / n)
  const extra = len % n
  const cols: string[][] = Array.from({ length: n }, () => [])
  let k = 0
  for (const col of order) {
    const h = full + (col < extra ? 1 : 0)
    cols[col] = chars.slice(k, k + h)
    k += h
  }
  let out = ''
  for (let r = 0; r <= full; r++) for (let c = 0; c < n; c++) if (cols[c][r] !== undefined) out += cols[c][r]
  return out
}

/** Raster für die Anzeige: Zeilen unter dem Schlüssel */
export function columnarGrid(text: string, key: string, removeSpaces = false, max = 60): string[][] {
  const n = columnOrder(key).length
  const chars = prep(text, removeSpaces).slice(0, max)
  const rows: string[][] = []
  for (let i = 0; i < chars.length; i += Math.max(1, n)) rows.push(chars.slice(i, i + Math.max(1, n)))
  return rows
}
