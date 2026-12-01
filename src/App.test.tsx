import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { SettingsProvider } from './settings/SettingsContext'

function setup(hash = '#/') {
  window.location.hash = hash
  return render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  )
}

async function go(hash: string) {
  await act(async () => {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
})
afterEach(cleanup)

describe('App-Grundgerüst', () => {
  it('zeigt die Startseite mit Suchfeld und Verlauf', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1, name: 'Codex' })).toBeTruthy()
    expect(screen.getByRole('searchbox', { name: 'Suche' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Suchen' })).toBeTruthy()
    expect(screen.getByText(/Verlauf speichern ist aus/)).toBeTruthy()
  })

  it('Tool-Name im Suchfeld zeigt passende Tools', async () => {
    setup()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'morse' } })
    expect(await screen.findByRole('link', { name: 'Morse' })).toBeTruthy()
  })

  it('Icon-Leiste hat alle Punkte mit aria-label, aktiver Punkt markiert', () => {
    setup()
    for (const name of ['Menü öffnen', 'Start', 'Decoder', 'Umrechner', 'Rechner', 'Werkbank', 'Verlauf', 'Einstellungen', 'Konto']) {
      expect(screen.getAllByRole(name === 'Menü öffnen' ? 'button' : 'link', { name }).length).toBeGreaterThan(0)
    }
    expect(screen.getByRole('link', { name: 'Start' }).getAttribute('aria-current')).toBe('page')
  })

  it('Seitenmenü öffnet und schliesst', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Menü öffnen' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Vigenère' })).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Sprache umschalten im Menü', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Menü öffnen' }))
    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('button', { name: 'Close menu' })).toBeTruthy()
    expect(document.documentElement.lang).toBe('en')
  })

  it('Hash-Routing: Tool-Seite und unbekannte Seite', async () => {
    setup()
    await go('#/decoder/caesar')
    expect(await screen.findByRole('heading', { name: 'Caesar' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Decoder' }).getAttribute('aria-current')).toBe('page')
    await go('#/gibts/nicht')
    expect(await screen.findByText('Seite nicht gefunden')).toBeTruthy()
  })

  it('Hell/Dunkel lässt sich in den Einstellungen übersteuern', async () => {
    setup('#/settings')
    await go('#/settings')
    fireEvent.click(await screen.findByRole('radio', { name: 'Dunkel' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(screen.getByRole('radio', { name: 'Automatisch' }))
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(JSON.parse(localStorage.getItem('codex.settings')!).theme).toBe('auto')
  })
})
