import { beforeEach, describe, expect, it } from 'vitest'
import { _setAccountForTests } from '../account/store'
import { filterHistory, EMPTY_FILTER } from './filter'
import { canUpload, fromRow, mergeRemote, ownerFor, toRow, type HistoryRow, type RemoteHistory } from './remote'
import { getPendingDeletes, historyStore } from './store'
import { syncNow, syncStore } from './sync'
import type { HistoryEntry } from './types'

const e = (id: string, time: number, patch: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id,
  time,
  tool: 'caesar',
  mode: 'encrypt',
  params: { input: 'A', shift: '3' },
  input: 'A',
  output: 'D',
  owner: 'guest',
  synced: false,
  ...patch,
})

const admin = { status: 'user' as const, userId: 'admin-id', email: 'x@y.ch', isAdmin: true }
const guest = { status: 'guest' as const, userId: 'guest-id' }

/** Datenbank im Speicher, die sich wie codex_history verhält */
function fakeRemote(initial: HistoryRow[] = []) {
  const rows = new Map(initial.map((r) => [r.id, r]))
  const calls: string[] = []
  const remote: RemoteHistory = {
    upsert: async (rs) => {
      calls.push(`upsert:${rs.map((r) => r.id).join(',')}`)
      rs.forEach((r) => rows.set(r.id, r))
      return true
    },
    list: async (limit) => [...rows.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit),
    remove: async (ids) => {
      calls.push(`remove:${ids.join(',')}`)
      ids.forEach((id) => rows.delete(id))
      return true
    },
  }
  return { remote, rows, calls }
}

beforeEach(async () => {
  await historyStore.clearLocal()
  historyStore._reset()
})

describe('Abbildung auf codex_history', () => {
  it('toRow/fromRow hin und zurück', () => {
    const x = e('a', Date.UTC(2026, 11, 1, 9, 12))
    const row = toRow(x, 'u1')
    expect(row).toMatchObject({ id: 'a', user_id: 'u1', owner: 'guest', created_at: '2026-12-01T09:12:00.000Z' })
    expect(fromRow(row)).toEqual({ ...x, synced: true })
  })

  it('Rechte wie in den RLS-Regeln', () => {
    expect(canUpload(e('a', 1, { owner: 'me' }), admin)).toBe(true)
    expect(canUpload(e('a', 1, { owner: 'guest' }), admin)).toBe(true)
    expect(canUpload(e('a', 1, { owner: 'guest' }), guest)).toBe(true)
    expect(canUpload(e('a', 1, { owner: 'me' }), guest)).toBe(false)
    expect(canUpload(e('a', 1), { status: 'user', userId: 'u', email: '', isAdmin: false })).toBe(false)
    expect(canUpload(e('a', 1), { status: 'signedOut' })).toBe(false)
    expect(ownerFor(admin)).toBe('me')
    expect(ownerFor(guest)).toBe('guest')
  })

  it('Zusammenführen: lokal Ungesendetes bleibt, anderswo Gelöschtes verschwindet', () => {
    const local = [e('neu', 300), e('alt-synced', 100, { synced: true }), e('weg', 200, { synced: true })]
    const remote = [e('alt-synced', 100, { synced: true, output: 'X' }), e('fremd', 250, { synced: true })]
    const merged = mergeRemote(local, remote, true)
    expect(merged.map((x) => x.id)).toEqual(['neu', 'fremd', 'alt-synced'])
    expect(merged.find((x) => x.id === 'alt-synced')?.output).toBe('X')
  })
})

describe('Sync', () => {
  it('Hauptkonto: lädt hoch, holt Gast-Einträge anderer Geräte und markiert als synchronisiert', async () => {
    _setAccountForTests(admin)
    const { remote, rows } = fakeRemote([toRow(e('gast-anderswo', 50), 'g9')])
    await historyStore.put(e('lokal', 100, { owner: 'me' }))
    await syncNow(remote)
    expect(rows.has('lokal')).toBe(true)
    expect(rows.get('lokal')?.user_id).toBe('admin-id')
    const snap = historyStore.getSnapshot()
    expect(snap.map((x) => x.id)).toEqual(['lokal', 'gast-anderswo'])
    expect(snap.every((x) => x.synced)).toBe(true)
  })

  it('Gast lädt nur Gast-Einträge hoch', async () => {
    _setAccountForTests(guest)
    const { remote, rows } = fakeRemote()
    await historyStore.put(e('g', 100, { owner: 'guest' }))
    await historyStore.put(e('m', 200, { owner: 'me' }))
    await syncNow(remote)
    expect([...rows.keys()]).toEqual(['g'])
  })

  it('offline gelöschte Einträge werden beim nächsten Sync entfernt gelöscht', async () => {
    _setAccountForTests(admin)
    const { remote, rows, calls } = fakeRemote()
    await historyStore.put(e('x', 100, { owner: 'me' }))
    await syncNow(remote)
    await historyStore.remove('x')
    expect(getPendingDeletes()).toEqual(['x'])
    await syncNow(remote)
    expect(calls).toContain('remove:x')
    expect(rows.has('x')).toBe(false)
    expect(getPendingDeletes()).toEqual([])
  })

  it('clearLocal leert nur das Gerät', async () => {
    _setAccountForTests(admin)
    const { remote, rows } = fakeRemote()
    await historyStore.put(e('x', 100, { owner: 'me' }))
    await syncNow(remote)
    await historyStore.clearLocal()
    expect(historyStore.getSnapshot()).toEqual([])
    expect(getPendingDeletes()).toEqual([])
    expect(rows.has('x')).toBe(true)
  })

  it('Änderung während des Hochladens geht nicht verloren', async () => {
    _setAccountForTests(admin)
    const f = fakeRemote()
    const upsert = f.remote.upsert
    f.remote.upsert = async (rs) => {
      // während der Anfrage tippt der Nutzer weiter
      await historyStore.put(e('x', 200, { owner: 'me', input: 'AB', output: 'DE' }))
      return upsert(rs)
    }
    await historyStore.put(e('x', 100, { owner: 'me' }))
    await syncNow(f.remote)
    const x = historyStore.getSnapshot().find((y) => y.id === 'x')!
    expect(x.input).toBe('AB')
    expect(x.synced).toBe(false)
    f.remote.upsert = upsert
    await syncNow(f.remote)
    expect(f.rows.get('x')?.input).toBe('AB')
  })

  it('während des Hochladens gelöschter Eintrag kommt nicht zurück', async () => {
    _setAccountForTests(admin)
    const f = fakeRemote()
    const upsert = f.remote.upsert
    f.remote.upsert = async (rs) => {
      const ok = await upsert(rs)
      await historyStore.remove('x')
      return ok
    }
    await historyStore.put(e('x', 100, { owner: 'me' }))
    await syncNow(f.remote)
    expect(historyStore.getSnapshot().some((y) => y.id === 'x')).toBe(false)
    f.remote.upsert = upsert
    await syncNow(f.remote)
    expect(f.rows.has('x')).toBe(false)
    expect(historyStore.getSnapshot().some((y) => y.id === 'x')).toBe(false)
  })

  it('clearLocal während des Syncs: alter Verlauf kommt nicht aufs Gerät zurück', async () => {
    _setAccountForTests(guest)
    const f = fakeRemote([toRow(e('alt', 50), 'g9')])
    const list = f.remote.list
    f.remote.list = async (n) => {
      await historyStore.clearLocal()
      return list(n)
    }
    await historyStore.put(e('g', 100))
    await syncNow(f.remote)
    expect(historyStore.getSnapshot()).toEqual([])
  })

  it('Fehler im Sync: Status «error» statt ewig «syncing»', async () => {
    _setAccountForTests(admin)
    const f = fakeRemote()
    f.remote.list = async () => {
      throw new Error('kaputt')
    }
    await historyStore.put(e('x', 100, { owner: 'me' }))
    await syncNow(f.remote)
    expect(syncStore.getSnapshot().state).toBe('error')
  })

  it('ohne Sitzung passiert nichts', async () => {
    _setAccountForTests({ status: 'signedOut' })
    const { remote, calls } = fakeRemote()
    await historyStore.put(e('x', 100))
    await syncNow(remote)
    expect(calls).toEqual([])
  })
})

describe('Verlauf filtern', () => {
  const now = new Date(2026, 11, 1, 12, 0)
  const day = 86400000
  const list = [
    e('a', now.getTime() - 1000, { input: 'HALLO', output: 'KDOOR', owner: 'me' }),
    e('b', now.getTime() - 3 * day, { tool: 'morse', input: 'SOS', output: '... --- ...' }),
    e('c', now.getTime() - 20 * day, { tool: 'vigenere', input: 'Geheim', output: 'xyz' }),
  ]
  const label = (x: HistoryEntry) => x.tool
  const ids = (f: Partial<typeof EMPTY_FILTER>) => filterHistory(list, { ...EMPTY_FILTER, ...f }, label, now).map((x) => x.id)

  it('Suche, Tool, Zeitraum, Besitzer', () => {
    expect(ids({ text: 'kdoor' })).toEqual(['a'])
    expect(ids({ text: 'morse' })).toEqual(['b'])
    expect(ids({ tool: 'vigenere' })).toEqual(['c'])
    expect(ids({ period: 'today' })).toEqual(['a'])
    expect(ids({ period: 'week' })).toEqual(['a', 'b'])
    expect(ids({ period: 'month' })).toEqual(['a', 'b', 'c'])
    expect(ids({ owner: 'me' })).toEqual(['a'])
    expect(ids({ owner: 'guest' })).toEqual(['b', 'c'])
  })
})
