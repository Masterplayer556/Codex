/// <reference lib="webworker" />
import { ops, type OpName } from './ops'

self.onmessage = async (e: MessageEvent<{ id: number; op: OpName; args: unknown[] }>) => {
  const { id, op, args } = e.data
  try {
    const fn = ops[op] as (...a: unknown[]) => unknown
    self.postMessage({ id, result: await fn(...args) })
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : String(err) })
  }
}
