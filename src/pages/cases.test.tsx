import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { _resetCases, addToCase, caseStore, createCase, deleteCase, mergeCases, setCaseNotes, type Case } from '../cases/cases'
import { historyStore } from '../history/store'
import { SettingsProvider } from '../settings/SettingsContext'

async function open(hash: string) {
  window.location.hash = hash
  render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  )
  await act(async () => {})
}

const entry = { id: 'h1', time: 1000, tool: 'caesar', mode: 'decrypt', params: { input: 'KDOOR', shift: '3' }, input: 'KDOOR', output: 'HALLO' }

beforeEach(async () => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de', guestSaveHistory: true }))
  _resetCases()
  await historyStore.clear()
})
afterEach(cleanup)

describe('Fall-Notizbuch (I14)', () => {
  it('anlegen, gleichnamig nicht doppelt, Ergebnis nur einmal, löschen', () => {
    const c = createCase(' GC12345 ')
    expect(createCase('gc12345').id).toBe(c.id)
    addToCase(c.id, entry)
    addToCase(c.id, entry)
    setCaseNotes(c.id, 'Final bei der Brücke')
    const s = caseStore.getSnapshot()[0]
    expect(s.name).toBe('GC12345')
    expect(s.entries).toHaveLength(1)
    expect(s.notes).toBe('Final bei der Brücke')
    expect(s.synced).toBe(false)
    deleteCase(c.id)
    expect(caseStore.getSnapshot()).toEqual([])
  })

  it('Zusammenführen: neuerer Stand gewinnt, Gelöschtes bleibt weg', () => {
    const k = (id: string, updatedAt: number, synced = true): Case => ({ id, name: id, notes: '', vars: '', entries: [], updatedAt, synced })
    const merged = mergeCases([k('a', 200, false), k('b', 100)], [k('a', 100), k('b', 300), k('x', 1)], ['x'])
    expect(merged.map((m) => `${m.id}:${m.updatedAt}`)).toEqual(['b:300', 'a:200'])
  })

  it('Seite: Fall anlegen und Ergebnis aus dem Verlauf hinzufügen', async () => {
    await historyStore.put({ ...entry, owner: 'guest', synced: false })
    await open('#/cases')
    fireEvent.change(await screen.findByLabelText('Neuer Fall'), { target: { value: 'GC777' } })
    fireEvent.click(screen.getByRole('button', { name: 'Fall anlegen' }))
    await act(async () => {})
    expect(await screen.findByRole('heading', { name: 'GC777' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Hinzufügen:/ }))
    expect(caseStore.getSnapshot()[0].entries.map((e) => e.output)).toEqual(['HALLO'])
    const link = screen.getByRole('link', { name: 'In Koordinaten-Formel verwenden' })
    fireEvent.change(screen.getByLabelText('Variablen'), { target: { value: 'A=3' } })
    expect(link.getAttribute('href')).toContain('vars=A%3D3')
  })
})
