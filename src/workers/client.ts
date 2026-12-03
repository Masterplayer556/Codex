// Rechenaufgaben im Web Worker. Zwei getrennte Worker:
// - «main»: kurze Aufgaben (Rechner, Erkennung, schnelle Knacker) – bleibt immer bereit
// - «heavy»: lange Suchen (Playfair, Enigma, Substitution, Audio, T9-Kontext) – abbrechbar per terminate(),
//   damit ein 60-s-Lauf weder den Rechner noch die Erkennung blockiert
import type { OpName, Ops } from './ops'

const HEAVY = new Set<OpName>(['playfairCrack', 'enigmaCrack', 'substitutionCrack', 'morseFile', 't9Context', 'spectroFind', 'stegoOp', 'affineCrack', 'railFenceCrack', 'bifidCrack', 'foursquareCrack', 'keywordGuess'] as OpName[])

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void; onProgress?: (p: unknown) => void }

export class AbortError extends Error {
  constructor() {
    super('aborted')
    this.name = 'AbortError'
  }
}

interface Pool {
  worker: Worker | null
  pending: Map<number, Pending>
}
const pools: Record<'main' | 'heavy', Pool> = { main: { worker: null, pending: new Map() }, heavy: { worker: null, pending: new Map() } }
let nextId = 1

/** Alle offenen Aufgaben eines Workers mit Fehler beenden und den Worker beim nächsten Aufruf neu starten */
function fail(pool: Pool, err: Error) {
  pool.worker?.terminate()
  pool.worker = null
  for (const p of pool.pending.values()) p.reject(err)
  pool.pending.clear()
}

function getWorker(pool: Pool): Worker | null {
  if (typeof Worker === 'undefined') return null
  if (!pool.worker) {
    const w = new Worker(new URL('./compute.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<{ id: number; result?: unknown; error?: string; progress?: unknown }>) => {
      const p = pool.pending.get(e.data.id)
      if (!p) return
      if ('progress' in e.data && !('result' in e.data) && !e.data.error) {
        p.onProgress?.(e.data.progress)
        return
      }
      pool.pending.delete(e.data.id)
      if (e.data.error) p.reject(new Error(e.data.error))
      else p.resolve(e.data.result)
    }
    // Absturz (z. B. Speicherlimit auf iOS) oder Modul nicht ladbar: nichts darf ewig warten
    w.onerror = (ev) => {
      ev.preventDefault?.()
      fail(pool, new Error('worker'))
    }
    w.onmessageerror = () => fail(pool, new Error('worker'))
    pool.worker = w
  }
  return pool.worker
}

export interface ComputeOptions {
  signal?: AbortSignal
  onProgress?: (p: unknown) => void
  /** Puffer übertragen statt kopieren (grosse Audio-/Bilddaten) */
  transfer?: Transferable[]
}

/** Führt eine Rechenaufgabe im Web Worker aus, damit die Oberfläche nie hängt. */
export function compute<K extends OpName>(op: K, ...args: Parameters<Ops[K]>): Promise<Awaited<ReturnType<Ops[K]>>> {
  return computeWith({}, op, ...args)
}

export async function computeWith<K extends OpName>(o: ComputeOptions, op: K, ...args: Parameters<Ops[K]>): Promise<Awaited<ReturnType<Ops[K]>>> {
  if (o.signal?.aborted) throw new AbortError()
  const heavy = HEAVY.has(op)
  const pool = pools[heavy ? 'heavy' : 'main']
  const w = getWorker(pool)
  if (!w) {
    // Nur in Tests (jsdom ohne Worker): direkt rechnen. Im Build fällt dieser Zweig weg (kein zweites nerdamer im Cache).
    if (import.meta.env.MODE !== 'test') throw new Error('worker')
    const { ops } = await import('./ops')
    return (ops[op] as (...a: unknown[]) => Awaited<ReturnType<Ops[K]>>)(...args)
  }
  const id = nextId++
  return new Promise<Awaited<ReturnType<Ops[K]>>>((resolve, reject) => {
    pool.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, onProgress: o.onProgress })
    o.signal?.addEventListener(
      'abort',
      () => {
        if (!pool.pending.has(id)) return
        pool.pending.delete(id)
        reject(new AbortError())
        // Lange Suche wirklich beenden: Worker neu starten (andere Aufgaben dort starten neu nicht – sie scheitern)
        if (heavy) fail(pool, new AbortError())
      },
      { once: true },
    )
    w.postMessage({ id, op, args }, o.transfer ?? [])
  })
}
