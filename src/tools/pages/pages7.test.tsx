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
const ready = () => screen.findByLabelText('Rechner-Modus', {}, { timeout: 10000 })
const key = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const row = (b: string) => screen.getByRole('button', { name: `Als Eingabebasis wählen: ${b}` }).querySelector('.prog-row__value')!.textContent

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
})
afterEach(cleanup)

describe('Programmierer', { timeout: 20000 }, () => {
  it('255 in allen Basen, Hex-Tasten nur in HEX', async () => {
    await open('#/calc/programmer')
    await ready()
    key('2')
    key('5')
    key('5')
    await waitFor(() => expect(row('HEX')).toBe('FF'))
    expect(row('BIN')).toBe('0000 0000 0000 0000 0000 0000 1111 1111')
    expect((screen.getByRole('button', { name: 'A' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Als Eingabebasis wählen: HEX' }))
    expect((screen.getByLabelText('Ausdruck') as HTMLInputElement).value).toBe('FF')
    expect((screen.getByRole('button', { name: 'A' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('Überlauf bei 8 Bit mit Vorzeichen', async () => {
    await open('#/calc/programmer?input=127%2B1&width=8')
    await ready()
    await waitFor(() => expect(row('DEC')).toBe('−128'))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mit Vorzeichen' }))
    await waitFor(() => expect(row('DEC')).toBe('128'))
  })
})

describe('Graph', { timeout: 20000 }, () => {
  it('zeigt Funktionsfelder und meldet ungültige Funktionen', async () => {
    await open('#/calc/graph?f=sin(x)')
    await ready()
    expect((screen.getByLabelText('Funktion 1') as HTMLInputElement).value).toBe('sin(x)')
    fireEvent.click(screen.getByRole('button', { name: '+ Funktion' }))
    fireEvent.change(screen.getByLabelText('Funktion 2'), { target: { value: 'a*x' } })
    expect(await screen.findByText('Ungültig (nur x als Variable)')).toBeTruthy()
  })
})

describe('Erweitert', { timeout: 20000 }, () => {
  it('Gleichung lösen', async () => {
    await open('#/calc/advanced?section=solve&input=x%5E2-5x%2B6%3D0')
    await ready()
    await waitFor(() => expect(screen.getByRole('region', { name: 'Lösungen' }).textContent).toMatch(/x = (3, 2|2, 3)/), { timeout: 5000 })
  })

  it('Statistik und Primfaktoren', async () => {
    await open('#/calc/advanced?section=stats')
    await ready()
    await waitFor(() => expect(screen.getByText('Mittelwert').nextSibling?.textContent).toBe('5'), { timeout: 5000 })
    fireEvent.change(screen.getByLabelText('Bereich'), { target: { value: 'primes' } })
    expect(await screen.findByText('2³ · 3² · 5', {}, { timeout: 5000 })).toBeTruthy()
    expect(screen.getByText('ggT').nextSibling?.textContent).toBe('12')
    expect(screen.getByText('kgV').nextSibling?.textContent).toBe("2'520")
  })

  it('Einheiten-Rechnen', async () => {
    await open('#/calc/advanced?section=units')
    await ready()
    await waitFor(() => expect(screen.getByRole('region', { name: 'Ausgabe' }).textContent).toContain('1.388888889 m / s'), { timeout: 5000 })
  })
})

describe('A1Z26', () => {
  it('Text → Zahlen', async () => {
    await open('#/decoder/a1z26?input=HALLO%20WELT')
    await screen.findByRole('heading', { name: 'A1Z26' }, { timeout: 10000 })
    expect(screen.getByRole('region', { name: 'Ausgabe' }).textContent).toContain('8-1-12-12-15 23-5-12-20')
  })
})
