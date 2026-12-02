// Enigma knacken, vereinfacht nach dem Vorbild der Turing-Bombe:
// 1. Mit Crib (bekanntes Klartext-Stück, z. B. «WETTERBERICHT»): alle Walzenlagen × Grundstellungen prüfen,
//    ob der Crib an seiner Stelle genau herauskommt (ohne Steckerbrett, Ringstellung AAA). Sehr schnell, weil fast
//    jede falsche Einstellung schon beim ersten Buchstaben scheitert. Ohne Positionsangabe werden alle Stellen
//    probiert, an denen kein Buchstabe auf sich selbst fällt (das kann die Enigma nicht).
// 2. Ohne Crib (lange Texte): Koinzidenzindex wählt die besten Walzenstellungen, danach wird das Steckerbrett
//    Paar für Paar mit Trigrammen verbessert (Hill Climbing).
import { toLetters, trigramScore } from '../../lang/trigrams'
import { enigma, REFLECTORS, ROTORS, type ReflectorName, type RotorName } from '../enigma'

export interface EnigmaCrackResult {
  rotors: [RotorName, RotorName, RotorName]
  reflector: ReflectorName
  positions: [number, number, number]
  plugboard: string
  text: string
  score: number
}

const L = (c: string) => c.charCodeAt(0) - 65
const WIRING = Object.fromEntries(Object.entries(ROTORS).map(([k, r]) => [k, Int8Array.from(r.wiring, L)])) as Record<RotorName, Int8Array>
const INVERSE = Object.fromEntries(
  Object.entries(WIRING).map(([k, w]) => {
    const inv = new Int8Array(26)
    w.forEach((v, i) => (inv[v] = i))
    return [k, inv]
  }),
) as Record<RotorName, Int8Array>
const NOTCH = Object.fromEntries(Object.entries(ROTORS).map(([k, r]) => [k, L(r.notch)])) as Record<RotorName, number>
const REFL = Object.fromEntries(Object.entries(REFLECTORS).map(([k, r]) => [k, Int8Array.from(r, L)])) as Record<ReflectorName, Int8Array>

/** Alle Walzenlagen (geordnet, ohne Wiederholung) aus einer Auswahl von Walzen */
export function rotorOrders(set: RotorName[]): [RotorName, RotorName, RotorName][] {
  const out: [RotorName, RotorName, RotorName][] = []
  for (const a of set) for (const b of set) for (const c of set) if (a !== b && b !== c && a !== c) out.push([a, b, c])
  return out
}

const m26 = (n: number) => ((n % 26) + 26) % 26

/** Schnelle Maschine (Ringe AAA): verschlüsselt Buchstaben 0–25 ab einer Stellung, plug = Steckerbrett-Tabelle */
function makeMachine(order: [RotorName, RotorName, RotorName], refl: ReflectorName) {
  const [w0, w1, w2] = order.map((r) => WIRING[r])
  const [i0, i1, i2] = order.map((r) => INVERSE[r])
  const n1 = NOTCH[order[1]]
  const n2 = NOTCH[order[2]]
  const rf = REFL[refl]
  return {
    /** Ein Buchstabe; pos wird weitergeschaltet (veränderbar) */
    press(pos: Int8Array, x: number, plug: Int8Array): number {
      if (pos[1] === n1) {
        pos[1] = (pos[1] + 1) % 26
        pos[0] = (pos[0] + 1) % 26
      } else if (pos[2] === n2) pos[1] = (pos[1] + 1) % 26
      pos[2] = (pos[2] + 1) % 26
      let c = plug[x]
      c = m26(w2[m26(c + pos[2])] - pos[2])
      c = m26(w1[m26(c + pos[1])] - pos[1])
      c = m26(w0[m26(c + pos[0])] - pos[0])
      c = rf[c]
      c = m26(i0[m26(c + pos[0])] - pos[0])
      c = m26(i1[m26(c + pos[1])] - pos[1])
      c = m26(i2[m26(c + pos[2])] - pos[2])
      return plug[c]
    },
  }
}

const NOPLUG = Int8Array.from({ length: 26 }, (_, i) => i)
const posName = (p: ArrayLike<number>) => Array.from(p, (v) => String.fromCharCode(65 + v)).join('')

/** Stellen, an denen der Crib stehen kann (kein Buchstabe auf sich selbst) */
export function cribOffsets(cipher: Uint8Array, crib: Uint8Array): number[] {
  const out: number[] = []
  for (let o = 0; o + crib.length <= cipher.length; o++) if (crib.every((c, i) => cipher[o + i] !== c)) out.push(o)
  return out
}

export interface CribOptions {
  rotors?: RotorName[]
  reflectors?: ReflectorName[]
  /** Stelle des Cribs in den Buchstaben (ohne Leerzeichen); undefined = alle möglichen Stellen */
  offset?: number
  max?: number
}

export function enigmaCribSearch(text: string, cribText: string, o: CribOptions = {}): EnigmaCrackResult[] {
  const cipher = toLetters(text)
  const crib = toLetters(cribText)
  if (crib.length < 4 || cipher.length < crib.length) return []
  const offsets = o.offset !== undefined ? (cribOffsets(cipher, crib).includes(o.offset) ? [o.offset] : []) : cribOffsets(cipher, crib).slice(0, 60)
  const hits: EnigmaCrackResult[] = []
  const pos = new Int8Array(3)
  for (const refl of o.reflectors ?? (['B'] as ReflectorName[]))
    for (const order of rotorOrders(o.rotors ?? (['I', 'II', 'III', 'IV', 'V'] as RotorName[]))) {
      const m = makeMachine(order, refl)
      for (const off of offsets)
        for (let a = 0; a < 26; a++)
          for (let b = 0; b < 26; b++)
            for (let c = 0; c < 26; c++) {
              // Stellung unmittelbar vor dem ersten Crib-Buchstaben
              pos[0] = a
              pos[1] = b
              pos[2] = c
              let ok = true
              for (let k = 0; k < crib.length; k++)
                if (m.press(pos, cipher[off + k], NOPLUG) !== crib[k]) {
                  ok = false
                  break
                }
              if (!ok) continue
              // Grundstellung am Textanfang suchen (off Schritte zurück)
              const start = findStart(m, [a, b, c], off)
              if (!start) continue
              const settings = { rotors: order, reflector: refl, rings: [0, 0, 0] as [number, number, number], positions: start, plugboard: '' }
              const plain = enigma(text, settings).output
              hits.push({ rotors: order, reflector: refl, positions: start, plugboard: '', text: plain, score: trigramScore(toLetters(plain)) })
            }
    }
  return hits.sort((x, y) => y.score - x.score).slice(0, o.max ?? 8)
}

function findStart(m: ReturnType<typeof makeMachine>, target: number[], steps: number): [number, number, number] | null {
  if (steps === 0) return target as [number, number, number]
  const pos = new Int8Array(3)
  for (let a = 0; a < 26; a++)
    for (let b = 0; b < 26; b++)
      for (let c = 0; c < 26; c++) {
        pos[0] = a
        pos[1] = b
        pos[2] = c
        for (let k = 0; k < steps; k++) m.press(pos, 0, NOPLUG)
        if (pos[0] === target[0] && pos[1] === target[1] && pos[2] === target[2]) return [a, b, c]
      }
  return null
}

function ioc(counts: Int32Array, n: number) {
  let s = 0
  for (let i = 0; i < 26; i++) s += counts[i] * (counts[i] - 1)
  return n > 1 ? s / (n * (n - 1)) : 0
}

export const ENIGMA_IOC_MIN = 120

/** Ohne Crib: Koinzidenzindex über alle Stellungen, dann Steckerbrett-Hill-Climbing auf den besten */
export function enigmaIocSearch(text: string, o: { rotors?: RotorName[]; reflectors?: ReflectorName[]; keep?: number } = {}): EnigmaCrackResult[] {
  const cipher = toLetters(text)
  if (cipher.length < ENIGMA_IOC_MIN) return []
  const sample = cipher.slice(0, Math.min(cipher.length, 160))
  const top: { order: [RotorName, RotorName, RotorName]; refl: ReflectorName; pos: [number, number, number]; ioc: number }[] = []
  const keep = o.keep ?? 12
  const pos = new Int8Array(3)
  const counts = new Int32Array(26)
  for (const refl of o.reflectors ?? (['B'] as ReflectorName[]))
    for (const order of rotorOrders(o.rotors ?? (['I', 'II', 'III'] as RotorName[]))) {
      const m = makeMachine(order, refl)
      for (let a = 0; a < 26; a++)
        for (let b = 0; b < 26; b++)
          for (let c = 0; c < 26; c++) {
            pos[0] = a
            pos[1] = b
            pos[2] = c
            counts.fill(0)
            for (let k = 0; k < sample.length; k++) counts[m.press(pos, sample[k], NOPLUG)]++
            const v = ioc(counts, sample.length)
            if (top.length < keep || v > top[top.length - 1].ioc) {
              top.push({ order, refl, pos: [a, b, c], ioc: v })
              top.sort((x, y) => y.ioc - x.ioc)
              if (top.length > keep) top.pop()
            }
          }
    }
  const results = top.map((t) => climbPlugboard(text, cipher, t.order, t.refl, t.pos))
  return results.sort((x, y) => y.score - x.score).slice(0, 5)
}

function climbPlugboard(text: string, cipher: Uint8Array, order: [RotorName, RotorName, RotorName], refl: ReflectorName, start: [number, number, number]): EnigmaCrackResult {
  const m = makeMachine(order, refl)
  const plug = Int8Array.from({ length: 26 }, (_, i) => i)
  const out = new Uint8Array(cipher.length)
  const pos = new Int8Array(3)
  const run = () => {
    pos.set(start)
    for (let k = 0; k < cipher.length; k++) out[k] = m.press(pos, cipher[k], plug)
    return trigramScore(out)
  }
  let score = run()
  for (let pairs = 0; pairs < 10; pairs++) {
    let best = { a: -1, b: -1, s: score }
    for (let a = 0; a < 26; a++) {
      if (plug[a] !== a) continue
      for (let b = a + 1; b < 26; b++) {
        if (plug[b] !== b) continue
        plug[a] = b
        plug[b] = a
        const s = run()
        if (s > best.s) best = { a, b, s }
        plug[a] = a
        plug[b] = b
      }
    }
    if (best.a < 0) break
    plug[best.a] = best.b
    plug[best.b] = best.a
    score = best.s
  }
  const pairs: string[] = []
  plug.forEach((v, i) => v > i && pairs.push(String.fromCharCode(65 + i, 65 + v)))
  const plugboard = pairs.join(' ')
  const plain = enigma(text, { rotors: order, reflector: refl, rings: [0, 0, 0], positions: start, plugboard }).output
  return { rotors: order, reflector: refl, positions: start, plugboard, text: plain, score }
}

export { posName }
