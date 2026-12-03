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

describe('Koordinaten: Formel und Kreuzpeilung (I10)', () => {
  it('füllt eine Formel aus und übernimmt sie als Eingabe', async () => {
    await open('#/convert/coords?formula=N%2047%C2%B0%202A.(B*2)C%20E%20008%C2%B0%203(A%2B1).DEF&vars=A%3D3%20B%3D4%20C%3D1%20D%3D5%20E%3D6%20F%3D8')
    await screen.findByRole('heading', { name: 'Koordinaten' }, { timeout: 10000 })
    fireEvent.click(screen.getByRole('button', { name: 'Als Eingabe übernehmen' }))
    expect((screen.getByLabelText('Eingabe') as HTMLInputElement).value).toBe('N 47° 23.81 E 008° 34.568')
    expect(screen.getByText(/Kreuzpeilung/)).toBeTruthy()
  })
})

describe('Wortmuster & Anagramme (I11)', () => {
  it('findet Wörter mit gleichem Muster aus dem Wörterbuch', async () => {
    await open('#/decoder/wordpattern?input=XQZZY&lang=de')
    await screen.findByRole('heading', { name: 'Wortmuster & Anagramme' }, { timeout: 10000 })
    // Nur in der Ergebnisliste suchen: der Hinweistext nennt HALLO als Beispiel
    const list = await screen.findByRole('region', { name: /^XQZZY · / }, { timeout: 15000 })
    expect(list.textContent).toMatch(/\bHALLO\b/)
  }, 20000)
})

describe('Symbol-Alphabete (I12)', () => {
  it('Maya: Stellen antippen ergibt die Zahl', async () => {
    await open('#/decoder/symbols?alphabet=maya&mode=decode')
    await screen.findByRole('heading', { name: 'Symbol-Alphabete' }, { timeout: 10000 })
    for (const d of ['5', '1', '5']) fireEvent.click(screen.getByRole('button', { name: d }))
    expect(screen.getByRole('region', { name: 'Ausgabe' }).textContent).toContain('2025')
  })
  it('Rosenkreuzer: Tastatur ergibt Buchstaben', async () => {
    await open('#/decoder/symbols?mode=decode')
    await screen.findByRole('heading', { name: 'Symbol-Alphabete' }, { timeout: 10000 })
    for (const ch of ['H', 'I']) fireEvent.click(screen.getByRole('button', { name: ch }))
    expect(screen.getByRole('region', { name: 'Ausgabe' }).textContent).toContain('HI')
  })
})

describe('Bifid/Vierquadrat knacken (I13)', () => {
  it('Knacken-Modus meldet zu kurzen Text', async () => {
    await open('#/decoder/foursquare?mode=crack&input=ABCDEFGHIK')
    await screen.findByRole('heading', { name: 'Vierquadrat' }, { timeout: 10000 })
    fireEvent.click(screen.getByRole('button', { name: 'Knacken starten' }))
    expect(await screen.findByText(/10 Buchstaben/, {}, { timeout: 10000 })).toBeTruthy()
  }, 20000)
})

describe('Schlüsselwort raten (I9)', () => {
  it('ist im Entschlüsseln-Modus von Vigenère da', async () => {
    await open('#/decoder/vigenere?mode=decrypt&input=Hallo')
    await screen.findByRole('heading', { name: 'Vigenère' }, { timeout: 10000 })
    expect(screen.getByText('Schlüsselwort raten (Wörterbuch)')).toBeTruthy()
  })
})
