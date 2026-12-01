import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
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

beforeEach(async () => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de', guestSaveHistory: true }))
  await historyStore.clear()
})
afterEach(cleanup)

describe('Startseite: Erkennung', () => {
  it('erkennt Caesar per Such-Knopf und leitet mit Eingabe und Verschiebung weiter', async () => {
    await open('#/')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'KDOOR ZHOW' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    const card = await screen.findByRole('article', { name: 'Erkennung' }, { timeout: 5000 })
    expect(card.textContent).toContain('Caesar · Verschiebung 3')
    expect(card.textContent).toContain('HALLO WELT')
    const go = screen.getByRole('link', { name: 'Zum Caesar-Decoder →' })
    expect(go.getAttribute('href')).toBe('#/decoder/caesar?input=KDOOR+ZHOW&mode=decrypt&shift=3')
    // Eintrag im Gast-Verlauf
    await waitFor(() => expect(historyStore.getSnapshot()[0]?.tool).toBe('detect'))
    expect(screen.getByRole('link', { name: /KDOOR ZHOW → HALLO WELT/ }).getAttribute('href')).toBe('#/?q=KDOOR+ZHOW&run=1')
  })

  it('andere Möglichkeiten lassen sich anzeigen', async () => {
    await open('#/')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'KDOOR ZHOW' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    await screen.findByRole('article', { name: 'Erkennung' }, { timeout: 5000 })
    fireEvent.click(screen.getAllByRole('button', { name: /anzeigen$/ })[0])
    expect(screen.getByRole('article', { name: 'Erkennung' }).textContent).not.toContain('Verschiebung 3 ·')
  })

  it('Base64: leitet zum Base64-Umrechner weiter', async () => {
    await open('#/')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'SGFsbG8gV2VsdA==' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    const card = await screen.findByRole('article', { name: 'Erkennung' }, { timeout: 5000 })
    expect(card.textContent).toContain('Hallo Welt')
    expect(screen.getByRole('link', { name: 'Zum Base64-Umrechner →' }).getAttribute('href')).toBe('#/convert/base64?input=SGFsbG8gV2VsdA%3D%3D&mode=decode')
  })

  it('A1Z26: leitet zum A1Z26-Decoder weiter', async () => {
    await open('#/')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '8-1-12-12-15' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    const card = await screen.findByRole('article', { name: 'Erkennung' }, { timeout: 5000 })
    expect(card.textContent).toContain('HALLO')
    expect(screen.getByRole('link', { name: 'Zum A1Z26-Decoder →' }).getAttribute('href')).toBe('#/decoder/a1z26?input=8-1-12-12-15&mode=decode')
  })

  it('aus dem Verlauf geöffnet: Erkennung läuft sofort', async () => {
    await open('#/?q=.%2E.%20---%20...&run=1')
    const card = await screen.findByRole('article', { name: 'Erkennung' }, { timeout: 5000 })
    expect(card.textContent).toContain('SOS')
  })
})

describe('Gast-Verlauf', () => {
  it('Tool-Arbeit wird automatisch gespeichert und erscheint auf der Startseite', async () => {
    await open('#/decoder/caesar')
    await screen.findByRole('heading', { name: 'Caesar' }, { timeout: 10000 })
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: 'HALLO WELT' } })
    await waitFor(() => expect(historyStore.getSnapshot()[0]?.output).toBe('KDOOR ZHOW'), { timeout: 4000 })
    const e = historyStore.getSnapshot()[0]
    expect(e).toMatchObject({ tool: 'caesar', mode: 'encrypt', input: 'HALLO WELT', owner: 'guest', synced: false })
    expect(e.params).toMatchObject({ input: 'HALLO WELT', mode: 'encrypt', shift: '3' })
  })

  it('ohne Schalter «Verlauf speichern» wird nichts gespeichert', async () => {
    localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de', guestSaveHistory: false }))
    await open('#/decoder/caesar')
    await screen.findByRole('heading', { name: 'Caesar' }, { timeout: 10000 })
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: 'HALLO' } })
    await new Promise((r) => setTimeout(r, 1800))
    expect(historyStore.getSnapshot()).toEqual([])
  })
})
