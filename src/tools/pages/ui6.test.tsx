import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../../App'
import { SettingsProvider } from '../../settings/SettingsContext'

async function open(hash: string, lang = 'de') {
  localStorage.setItem('codex.settings', JSON.stringify({ lang }))
  window.location.hash = hash
  render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  )
  await act(async () => {})
}

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('Kleine UI-Fehler (B24)', () => {
  it('Platzhalter zeigen Beispiele als «z. B. …»', async () => {
    await open('#/decoder/bifid')
    await screen.findByRole('heading', { name: 'Bifid' }, { timeout: 10000 })
    expect(screen.getByLabelText('Schlüsselwort').getAttribute('placeholder')).toBe('z. B. GEHEIM')
  })

  it('Zahlwörter folgen der App-Sprache (Englisch)', async () => {
    await open('#/convert/numberwords?mode=toDigits', 'en')
    await screen.findByRole('heading', { name: 'Number words' }, { timeout: 10000 })
    expect(screen.getByLabelText('Input').getAttribute('placeholder')).toBe('e.g. two hundred forty')
  })

  it('Morse warnt, wenn Punkt und Strich gleich sind', async () => {
    await open('#/convert/morse?mode=toText&dot=x&dash=x')
    await screen.findByRole('heading', { name: 'Morse' }, { timeout: 10000 })
    expect(screen.getByRole('alert').textContent).toMatch(/unterscheiden/)
  })

  it('Koordinaten: ungültige Peilung meldet einen Fehler, gültige zeigt den Zielpunkt zum Kopieren', async () => {
    await open('#/convert/coords?input=47.5%2C8.5&format=dd')
    await screen.findByRole('heading', { name: 'Koordinaten' }, { timeout: 10000 })
    fireEvent.change(screen.getByLabelText('Distanz (m)'), { target: { value: '100' } })
    fireEvent.change(screen.getByLabelText('Richtung (Grad, 0 = Nord)'), { target: { value: 'Nord' } })
    expect(screen.getByRole('alert').textContent).toMatch(/Peilung/)
    fireEvent.change(screen.getByLabelText('Richtung (Grad, 0 = Nord)'), { target: { value: '0' } })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: 'Kopieren: Zielpunkt' })).toBeTruthy()
  })
})

describe('Eingabe/Ausgabe-Knöpfe (I1)', () => {
  it('«Als Eingabe» übernimmt die Ausgabe, «Leeren» löscht die Eingabe', async () => {
    await open('#/decoder/caesar?input=ABC&shift=1')
    await screen.findByRole('heading', { name: 'Caesar' }, { timeout: 10000 })
    const input = screen.getByLabelText('Eingabe') as HTMLTextAreaElement
    expect(input.value).toBe('ABC')
    fireEvent.click(screen.getByRole('button', { name: 'Als Eingabe' }))
    expect(input.value).toBe('BCD')
    fireEvent.click(screen.getByRole('button', { name: 'Leeren' }))
    expect(input.value).toBe('')
  })
})
