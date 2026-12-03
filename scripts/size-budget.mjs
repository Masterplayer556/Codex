// Grössen-Budget (take-my-usage I20): bricht ab, wenn der Build zu gross wird. Aufruf nach dem Build: npm run size
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const KB = 1024
/** Grenzen in Bytes (gzip, ausser «gesamt»); aktuelle Werte stehen in der Ausgabe */
const BUDGET = {
  'Start (JS+CSS, gzip)': 175 * KB,
  'JavaScript gesamt (gzip)': 1250 * KB,
  'Build gesamt (roh)': 7.5 * KB * KB,
}

const dist = 'dist'
const gz = (f) => gzipSync(readFileSync(f)).length
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const entry = [...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+\.(?:js|css))"/g)].map((m) => join(dist, m[1]))
const all = walk(dist)
const actual = {
  'Start (JS+CSS, gzip)': entry.reduce((s, f) => s + gz(f), 0),
  'JavaScript gesamt (gzip)': all.filter((f) => f.endsWith('.js')).reduce((s, f) => s + gz(f), 0),
  'Build gesamt (roh)': all.reduce((s, f) => s + statSync(f).size, 0),
}

let ok = entry.length > 0
if (!ok) console.error('Keine Start-Dateien in dist/index.html gefunden')
const fmt = (b) => (b >= KB * KB ? `${(b / KB / KB).toFixed(2)} MB` : `${(b / KB).toFixed(1)} KB`)
for (const [k, limit] of Object.entries(BUDGET)) {
  const v = actual[k]
  const pass = v <= limit
  ok &&= pass
  console.log(`${pass ? '✓' : '✗'} ${k}: ${fmt(v)} (Grenze ${fmt(limit)})`)
}
if (!ok) process.exit(1)
