import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../../App'
import { SettingsProvider } from '../../settings/SettingsContext'

async function open(hash: string) {
  window.location.hash = hash
  render(
    <SettingsProvider>
      <App />
    </SettingsProvider>,
  )
  await act(async () => {})
}

const key = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de', angle: 'deg' }))
})
afterEach(cleanup)

describe('Rechner', { timeout: 20000 }, () => {
  it('Tastenfeld: √2 × sin(30) = 0.7071067812, exakt √2/2', async () => {
    await open('#/calc/scientific')
    await screen.findByRole('heading', { name: 'Rechner' }, { timeout: 10000 })
    key('√, Wurzel')
    key('2')
    key('), Klammer zu')
    key('×, mal')
    key('sin')
    key('3')
    key('0')
    key('), Klammer zu')
    expect((screen.getByLabelText('Ausdruck') as HTMLInputElement).value).toBe('√(2)×sin(30)')
    const out = () => document.querySelector('.calc-display__result')!.textContent
    // Die erste Rechnung lädt math.js nach – auf langsamen CI-Rechnern dauert das über 1 s
    await waitFor(() => expect(out()).toBe('0.7071067812'), { timeout: 10000 })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Exakt anzeigen' }))
    await waitFor(() => expect(out()).toBe('√2/2'), { timeout: 4000 })
    key('=, Berechnen')
    expect(await screen.findByRole('button', { name: /Rechnung übernehmen: √\(2\)×sin\(30\) = √2\/2/ })).toBeTruthy()
  })

  it('nach = rechnet ein Operator mit Ans weiter', async () => {
    await open('#/calc/scientific?input=20%2B1')
    await screen.findByRole('heading', { name: 'Rechner' }, { timeout: 10000 })
    key('=, Berechnen')
    key('×, mal')
    key('2')
    expect((screen.getByLabelText('Ausdruck') as HTMLInputElement).value).toBe('Ans×2')
    await waitFor(() => expect(document.querySelector('.calc-display__result')!.textContent).toBe('42'))
  })

  it('2nd schaltet auf Umkehrfunktionen', async () => {
    await open('#/calc/scientific')
    await screen.findByRole('heading', { name: 'Rechner' }, { timeout: 10000 })
    key('2nd, Zweite Belegung')
    fireEvent.click(screen.getByRole('button', { name: 'sin⁻¹' }))
    expect((screen.getByLabelText('Ausdruck') as HTMLInputElement).value).toBe('asin(')
  })
})

describe('Zahlensysteme', () => {
  it('255 ↔ 0xFF ↔ 1111 1111 live', async () => {
    await open('#/convert/numbers')
    await screen.findByRole('heading', { name: 'Zahlensysteme' }, { timeout: 10000 })
    fireEvent.change(screen.getByLabelText('DEC · Dezimal'), { target: { value: '255' } })
    expect((screen.getByLabelText('HEX · Hexadezimal') as HTMLInputElement).value).toBe('FF')
    expect((screen.getByLabelText('BIN · Binär') as HTMLInputElement).value).toBe('1111 1111')
    expect((screen.getByLabelText('OCT · Oktal') as HTMLInputElement).value).toBe('377')
    fireEvent.focus(screen.getByLabelText('HEX · Hexadezimal'))
    fireEvent.change(screen.getByLabelText('HEX · Hexadezimal'), { target: { value: '0x10' } })
    expect((screen.getByLabelText('DEC · Dezimal') as HTMLInputElement).value).toBe('16')
  })

  it('meldet ungültige Ziffern', async () => {
    await open('#/convert/numbers?base=2&input=102')
    expect(await screen.findByText('Ungültige Ziffer für Binär')).toBeTruthy()
  })
})

describe('Morse', () => {
  it('Text → Morse und Erkennung von Morse-Eingaben', async () => {
    await open('#/convert/morse?input=SOS')
    await screen.findByRole('heading', { name: 'Morse' }, { timeout: 10000 })
    expect(screen.getByRole('region', { name: 'Ausgabe' }).textContent).toContain('... --- ...')
    expect(screen.getByText(/Dauer: /)).toBeTruthy()
  })

  it('Morse-Eingabe öffnet direkt Morse → Text', async () => {
    await open('#/convert/morse?input=' + encodeURIComponent('.... .. / -.. ..-'))
    await screen.findByRole('heading', { name: 'Morse' }, { timeout: 10000 })
    expect(screen.getByRole('radio', { name: 'Morse → Text' })).toHaveProperty('checked', true)
    expect(screen.getByRole('region', { name: 'Ausgabe' }).textContent).toContain('HI DU')
  })
})
