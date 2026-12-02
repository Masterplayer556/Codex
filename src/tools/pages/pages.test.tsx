import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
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

const output = () => screen.getByRole('region', { name: /Ausgabe|Pigpen|Sehr wahrscheinlich/ })

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
})
afterEach(cleanup)

describe('Caesar-Seite', () => {
  it('verschlüsselt mit Startwerten aus der URL', async () => {
    await open('#/decoder/caesar?input=HALLO%20WELT&shift=3')
    expect(await screen.findByRole('heading', { name: 'Caesar' }, { timeout: 10000 })).toBeTruthy()
    expect(output().textContent).toContain('KDOOR ZHOW')
  })

  it('−/+ ändert die Verschiebung', async () => {
    await open('#/decoder/caesar?input=A&shift=3')
    await screen.findByRole('heading', { name: 'Caesar' }, { timeout: 10000 })
    fireEvent.click(screen.getByRole('button', { name: 'Erhöhen' }))
    expect(output().textContent).toContain('E')
  })

  it('Walze dreht mit Umlauf, zeigt die Zuordnung und die Häufigkeit', async () => {
    await open('#/decoder/caesar?input=EEEEE&shift=1')
    await screen.findByRole('heading', { name: 'Caesar' }, { timeout: 10000 })
    expect(screen.getByRole('img', { name: 'Walze: A wird zu B' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Walze eine Stelle zurück' }))
    expect(screen.getByRole('img', { name: 'Walze: A wird zu Z' })).toBeTruthy()
    expect(output().textContent).toContain('DDDDD')
    fireEvent.click(screen.getByRole('button', { name: 'Walze eine Stelle weiter' }))
    fireEvent.click(screen.getByRole('button', { name: 'Walze eine Stelle weiter' }))
    expect(output().textContent).toContain('GGGGG')
    expect(screen.getByText(/Buchstabenhäufigkeit der Ausgabe: G 5/)).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Entschlüsseln' }))
    expect(screen.getByRole('img', { name: 'Walze: C wird zu A' })).toBeTruthy()
  })

  it('Knacken zeigt die richtige Lösung oben und übernimmt sie', async () => {
    await open('#/decoder/caesar?input=KDOOR%20ZHOW&mode=crack')
    await screen.findByRole('heading', { name: 'Caesar' }, { timeout: 10000 })
    const best = screen.getByRole('region', { name: /Sehr wahrscheinlich · Verschiebung 3/ })
    expect(best.textContent).toContain('HALLO WELT')
    fireEvent.click(screen.getAllByRole('button', { name: /Verschiebung/ })[0])
    expect(screen.getByRole('radio', { name: 'Entschlüsseln' })).toHaveProperty('checked', true)
  })
})

describe('Vigenère-Seite', () => {
  it('verschlüsselt mit Schlüsselwort', async () => {
    await open('#/decoder/vigenere?input=ATTACKATDAWN&key=LEMON')
    await screen.findByRole('heading', { name: 'Vigenère' }, { timeout: 10000 })
    expect(output().textContent).toContain('LXFOPVEFRNHR')
  })

  it('meldet zu kurzen Text beim Knacken', async () => {
    await open('#/decoder/vigenere?input=LXFOPVEFRNHR&mode=crack')
    expect(await screen.findByText(/Zu kurz zum Knacken: 12 Buchstaben/, {}, { timeout: 3000 })).toBeTruthy()
  })
})

describe('Pigpen-Seite', () => {
  it('Text → Pigpen zeigt Symbole', async () => {
    await open('#/decoder/pigpen?input=AB')
    await screen.findByRole('heading', { name: 'Pigpen' }, { timeout: 10000 })
    expect(output().querySelectorAll('svg.pigpen-glyph')).toHaveLength(2)
  })

  it('Symbol-Tastatur → Text', async () => {
    await open('#/decoder/pigpen?mode=decrypt')
    await screen.findByRole('heading', { name: 'Pigpen' }, { timeout: 10000 })
    fireEvent.click(screen.getByRole('button', { name: 'Raster unten Mitte' })) // H
    fireEvent.click(screen.getByRole('button', { name: 'Raster oben rechts mit Punkt' })) // L
    fireEvent.click(screen.getByRole('button', { name: 'Leerzeichen' }))
    fireEvent.click(screen.getByRole('button', { name: 'X oben' })) // S
    expect(output().textContent).toContain('HL S')
    fireEvent.click(screen.getByRole('radio', { name: 'Alternativ' }))
    expect(output().textContent).toContain('HP J')
    fireEvent.click(screen.getByRole('button', { name: 'Letztes Symbol löschen' }))
    expect(output().textContent).toContain('HP ')
  })
})
