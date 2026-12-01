import type { OpName, Ops } from './ops'

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void }

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, Pending>()

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null
  if (!worker) {
    worker = new Worker(new URL('./compute.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
      const p = pending.get(e.data.id)
      if (!p) return
      pending.delete(e.data.id)
      if (e.data.error) p.reject(new Error(e.data.error))
      else p.resolve(e.data.result)
    }
  }
  return worker
}

/** Führt eine Rechenaufgabe im Web Worker aus, damit die Oberfläche nie hängt. */
export async function compute<K extends OpName>(op: K, ...args: Parameters<Ops[K]>): Promise<Awaited<ReturnType<Ops[K]>>> {
  const w = getWorker()
  if (!w) {
    const { ops } = await import('./ops')
    return (ops[op] as (...a: unknown[]) => Awaited<ReturnType<Ops[K]>>)(...args)
  }
  const id = nextId++
  return new Promise<Awaited<ReturnType<Ops[K]>>>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject })
    w.postMessage({ id, op, args })
  })
}
