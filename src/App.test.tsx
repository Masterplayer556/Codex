import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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

  it('Glas-Leiste hat alle Punkte mit Namen, aktiver Tab markiert', () => {
    setup()
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    for (const name of ['Start', 'Decoder', 'Umrechner', 'Rechner']) {
      expect(within(nav).getByRole('link', { name })).toBeTruthy()
    }
    expect(within(nav).getByRole('button', { name: 'Mehr' }).getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByRole('button', { name: 'Suchen oder erkennen' })).toBeTruthy()
    expect(within(nav).getByRole('link', { name: 'Start' }).getAttribute('aria-current')).toBe('page')
    // Konto direkt auf der Startseite
    expect(screen.getByRole('link', { name: 'Konto' }).getAttribute('href')).toBe('#/account')
  })

  it('«Mehr» öffnet ein Blatt mit allen Tools und schliesst mit Escape', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Mehr' }))
    const dialog = screen.getByRole('dialog')
    for (const name of ['Vigenère', 'Morse', 'Graph', 'Werkbank', 'Verlauf', 'Einstellungen', 'Konto']) {
      expect(within(dialog).getByRole('link', { name })).toBeTruthy()
    }
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Sprache umschalten im Blatt', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Mehr' }))
    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('button', { name: 'Close menu' })).toBeTruthy()
    expect(document.documentElement.lang).toBe('en')
  })

  it('Seiten unter «Mehr» markieren den Mehr-Tab, Bereiche färben die App', async () => {
    setup()
    await go('#/history')
    expect(screen.getByRole('button', { name: 'Mehr' }).getAttribute('aria-current')).toBe('page')
    expect(document.querySelector('.app')?.getAttribute('data-area')).toBe('history')
    await go('#/convert/morse')
    expect(document.querySelector('.app')?.getAttribute('data-area')).toBe('convert')
  })

  it('Suchknopf der Leiste führt zur Startseite mit Fokus im Suchfeld', async () => {
    setup('#/settings')
    await go('#/settings')
    fireEvent.click(screen.getByRole('button', { name: 'Suchen oder erkennen' }))
    await act(async () => {
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(document.activeElement?.id).toBe('home-search')
  })

  it('Hash-Routing: Tool-Seite und unbekannte Seite', async () => {
    setup()
    await go('#/decoder/caesar')
    expect(await screen.findByRole('heading', { name: 'Caesar' })).toBeTruthy()
    expect(within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('link', { name: 'Decoder' }).getAttribute('aria-current')).toBe('page')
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
