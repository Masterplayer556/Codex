import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../../App'
import { SettingsProvider } from '../../settings/SettingsContext'
import { _resetRecipes } from '../../workbench/recipes'

async function open(hash: string) {
  window.location.hash = hash
  render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  )
  await act(async () => {})
}
const heading = (name: string) => screen.findByRole('heading', { name }, { timeout: 10000 })
const out = () => screen.getByRole('region', { name: 'Ausgabe' }).querySelector('.output-card__value')!.textContent

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
  _resetRecipes()
})
afterEach(cleanup)

describe('Umrechner-Seiten', () => {
  it('Base64: Hallo ↔ SGFsbG8=', async () => {
    await open('#/convert/base64?input=Hallo')
    await heading('Base64')
    expect(out()).toBe('SGFsbG8=')
    fireEvent.click(screen.getByRole('radio', { name: 'Dekodieren' }))
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: 'SGFsbG8=' } })
    await waitFor(() => expect(out()).toBe('Hallo'))
  })

  it('URL, Zeichencodes, Fehlermeldung', async () => {
    await open('#/convert/ascii?input=Hallo&format=hex')
    await heading('Text ↔ ASCII/Unicode')
    expect(out()).toBe('48 61 6C 6C 6F')
    cleanup()
    await open('#/convert/url?input=a%25zz&mode=decode')
    await heading('URL-Encoding')
    expect(screen.getByRole('alert').textContent).toBe('Ungültige %-Folge.')
  })

  it('Römische Zahlen in beide Richtungen', async () => {
    await open('#/convert/roman?input=1994')
    await heading('Römische Zahlen')
    expect((screen.getByLabelText('Römisch') as HTMLInputElement).value).toBe('MCMXCIV')
    fireEvent.focus(screen.getByLabelText('Römisch'))
    fireEvent.change(screen.getByLabelText('Römisch'), { target: { value: 'MMXXVI' } })
    expect((screen.getByLabelText('Zahl (1–3999)') as HTMLInputElement).value).toBe('2026')
  })

  it('Einheiten: 100 °C = 212 °F', async () => {
    await open('#/convert/units?input=100&from=%C2%B0C&to=%C2%B0F')
    await heading('Einheiten')
    expect(out()).toBe('212 °F')
    fireEvent.click(screen.getByRole('button', { name: 'Einheiten tauschen' }))
    await waitFor(() => expect(out()).toBe('37.77777778 °C'))
  })
})

describe('Werkbank', () => {
  it('Kette mit Zwischenergebnissen, Reihenfolge ändern, Rezept speichern', async () => {
    await open('#/workbench?input=HALLO%20WELT')
    await heading('Werkbank')
    const add = screen.getByLabelText('+ Schritt hinzufügen …')
    fireEvent.change(add, { target: { value: 'caesar-encrypt' } })
    fireEvent.change(add, { target: { value: 'base64-encode' } })
    await waitFor(() => expect(out()).toBe('S0RPT1IgWkhPVw=='))
    expect(screen.getAllByLabelText('Zwischenergebnis')[0].textContent).toBe('KDOOR ZHOW')
    fireEvent.click(screen.getByRole('button', { name: 'Nach oben: Base64 kodieren' }))
    // erst Base64 (SEFMTE8gV0VMVA==), dann Caesar +3
    await waitFor(() => expect(out()).toBe('VHIPWH8jY0YPYD=='))
    expect(screen.getAllByLabelText('Zwischenergebnis')[0].textContent).toBe('SEFMTE8gV0VMVA==')
    fireEvent.change(screen.getByLabelText('Name des Rezepts'), { target: { value: 'Mein Rezept' } })
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(await screen.findByRole('button', { name: 'Rezept laden: Mein Rezept' })).toBeTruthy()
  })

  it('«In Werkbank» übernimmt Eingabe und Verfahren aus dem Tool', async () => {
    await open('#/decoder/caesar?input=HALLO&shift=5')
    await heading('Caesar')
    fireEvent.click(screen.getByRole('button', { name: 'In Werkbank' }))
    await heading('Werkbank')
    expect((screen.getByLabelText('Eingabe') as HTMLTextAreaElement).value).toBe('HALLO')
    expect((screen.getByLabelText('Verschiebung') as HTMLInputElement).value).toBe('5')
    await waitFor(() => expect(out()).toBe('MFQQT'))
  })

  it('Fehler in einem Schritt wird angezeigt', async () => {
    await open('#/workbench?input=%21%21&steps=' + encodeURIComponent('[{"op":"base64-decode","p":{}},{"op":"text-upper","p":{}}]'))
    await heading('Werkbank')
    expect(await screen.findByText(/Fehler in diesem Schritt/)).toBeTruthy()
    expect(screen.getByText('Übersprungen (Fehler davor)')).toBeTruthy()
  })
})

describe('Morse tippen', () => {
  it('Taste erkennt Punkt und Strich', async () => {
    await open('#/convert/morse?tab=tap')
    await heading('Morse')
    const key = screen.getByRole('button', { name: 'Morse-Taste' })
    const press = async (ms: number) => {
      fireEvent.keyDown(key, { key: ' ' })
      await new Promise((r) => setTimeout(r, ms))
      fireEvent.keyUp(key, { key: ' ' })
      await new Promise((r) => setTimeout(r, 90))
    }
    await press(80)
    await press(300)
    await new Promise((r) => setTimeout(r, 600))
    await waitFor(() => expect(out()).toBe('A'), { timeout: 2000 })
  })
})
