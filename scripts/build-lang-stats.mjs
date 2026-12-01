// Berechnet Buchstaben- und Buchstabenpaar-Statistiken (DE/EN) aus Textdateien.
// Quelle der V1-Daten: je 20 Wikipedia-Artikel (Wikitext, Markup entfernt).
// Gespeichert werden nur gerundete Log-Wahrscheinlichkeiten, kein Text.
//
// Aufruf: node scripts/build-lang-stats.mjs <ordner-de> <ordner-en> > src/lang/stats.json
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const LETTERS = 'abcdefghijklmnopqrstuvwxyzäöüß'
const N = LETTERS.length

function clean(wiki) {
  let s = wiki
  s = s.replace(/<ref[^>]*\/>/g, ' ').replace(/<ref[\s\S]*?<\/ref>/g, ' ')
  s = s.replace(/<!--[\s\S]*?-->/g, ' ')
  // Vorlagen {{…}} (verschachtelt) entfernen
  for (let i = 0; i < 6; i++) s = s.replace(/\{\{[^{}]*\}\}/g, ' ')
  s = s.replace(/\{\|[\s\S]*?\|\}/g, ' ') // Tabellen
  s = s.replace(/\[\[(?:Datei|Bild|File|Image|Kategorie|Category):[^\]]*(?:\[\[[^\]]*\]\][^\]]*)*\]\]/gi, ' ')
  s = s.replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
  s = s.replace(/\[https?:[^\s\]]+\s?([^\]]*)\]/g, '$1')
  s = s.replace(/https?:\/\/\S+/g, ' ')
  s = s.replace(/<[^>]+>/g, ' ')
  s = s.replace(/^[*#:;=|!].*$/gm, (line) => (line.startsWith('*') || line.startsWith('#') ? line.slice(1) : ' '))
  return s
}

const translit = (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')

function stats(text) {
  const uni = new Array(N).fill(0)
  const bi = new Array(N * N).fill(0)
  const words = text.toLowerCase().split(/[^a-zäöüß]+/)
  let letters = 0
  for (const w of words) {
    if (!w) continue
    for (let i = 0; i < w.length; i++) {
      const a = LETTERS.indexOf(w[i])
      uni[a]++
      letters++
      if (i > 0) bi[LETTERS.indexOf(w[i - 1]) * N + a]++
    }
  }
  const total = uni.reduce((a, b) => a + b, 0)
  // Laplace-Glättung (add-0.5), Log-Wahrscheinlichkeiten mit 3 Nachkommastellen
  const r = (x) => Math.round(x * 1000) / 1000
  const logUni = uni.map((c) => r(Math.log((c + 0.5) / (total + 0.5 * N))))
  const logBi = []
  for (let a = 0; a < N; a++) {
    const row = bi.slice(a * N, a * N + N)
    const rowTotal = row.reduce((x, y) => x + y, 0)
    for (let b = 0; b < N; b++) logBi.push(r(Math.log((row[b] + 0.5) / (rowTotal + 0.5 * N))))
  }
  // Koinzidenzindex (Friedman) über A–Z bzw. das volle Alphabet
  const ioc = uni.reduce((s, c) => s + c * (c - 1), 0) / (total * (total - 1))
  return { letters, ioc: Math.round(ioc * 1e5) / 1e5, uni: logUni, bi: logBi }
}

const readDir = (dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.txt'))
    .map((f) => clean(readFileSync(join(dir, f), 'utf8')))
    .join('\n')

const [deDir, enDir] = process.argv.slice(2)
const de = readDir(deDir)
const en = readDir(enDir)
const out = {
  letters: LETTERS,
  source: 'Wikipedia (je 20 Artikel DE/EN), nur aggregierte Statistik',
  de: stats(de),
  'de-ascii': stats(translit(de.toLowerCase())),
  en: stats(en),
}
process.stdout.write(JSON.stringify(out) + '\n')
