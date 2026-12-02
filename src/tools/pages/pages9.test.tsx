import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../../App'
import { enigma } from '../../ciphers/enigma'
import { vigenereEncrypt } from '../../ciphers/vigenere'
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

const heading = (name: string) => screen.findByRole('heading', { name, level: 1 }, { timeout: 10000 })
const output = () => screen.getByRole('region', { name: /Ausgabe|Sehr wahrscheinlich/ })

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
})
afterEach(cleanup)

describe('Neue Chiffren', () => {
  it('Atbash mit Erklärung und Spiegel-Tabelle', async () => {
    await open('#/decoder/atbash?input=Hallo%20Welt')
    await heading('Atbash')
    expect(output().textContent).toContain('Szool Dvog')
    // Erklärung: kurzer Satz sichtbar, Details aufklappbar
    const summary = screen.getByText(/Spiegelt das Alphabet/)
    const details = summary.closest('details')!
    expect(details.open).toBe(false)
    fireEvent.click(summary)
    expect(within(details).getByText(/Eigenes Alphabet/)).toBeTruthy()
    expect(screen.getByRole('figure', { name: /Spiegel-Tabelle/ })).toBeTruthy()
  })

  it('Gartenzaun: verschlüsseln, Raster und Knacken', async () => {
    await open('#/decoder/railfence?input=WEAREDISCOVEREDFLEEATONCE&rails=3')
    await heading('Gartenzaun (Rail Fence)')
    expect(output().textContent).toContain('WECRLTEERDSOEEFEAOCAIVDEN')
    expect(screen.getByRole('figure', { name: 'Zickzack' })).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Erhöhen' })[0])
    expect(screen.getByText(/4 Schienen/)).toBeTruthy()
  })

  it('Gartenzaun knacken findet die Schienenzahl', async () => {
    await open('#/decoder/railfence?mode=crack&input=' + encodeURIComponent('Dsetrshusnwrgee peeeaWt  ieec  idhnzrn tötn ia'))
    await heading('Gartenzaun (Rail Fence)')
    expect((await screen.findByRole('region', { name: /Sehr wahrscheinlich|Wahrscheinlich|Unsicher/ }, { timeout: 5000 })).textContent).toMatch(/Schienen/)
  })

  it('Playfair: Wikipedia-Beispiel und Fehler bei ungerader Länge', async () => {
    await open('#/decoder/playfair?input=' + encodeURIComponent('Hide the gold in the tree stump') + '&key=' + encodeURIComponent('playfair example'))
    await heading('Playfair')
    expect(output().textContent).toContain('BM OD ZB XD NA BE KU DM UI XM MO UV IF')
    expect(screen.getByRole('figure', { name: /Schlüsselquadrat: P L A Y F I R E X M/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Entschlüsseln' }))
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: 'ABC' } })
    expect(await screen.findByRole('alert')).toBeTruthy()
  })

  it('Vigenère Autokey: richtige Ausgabe und Knacken', async () => {
    await open('#/decoder/vigenere?input=ATTACKATDAWN&key=QUEENLY&variant=autokey')
    await heading('Vigenère')
    expect(output().textContent).toContain('QNXEPVYTWTWP')
    const plain =
      'Am Morgen ging die Familie in den Wald, um Pilze zu sammeln. Der Vater kannte viele gute Plaetze, doch es hatte lange nicht geregnet.'
    const c = vigenereEncrypt(plain, { key: 'WALD', umlaut: 'without', variant: 'autokey' })
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: c } })
    fireEvent.click(screen.getByRole('radio', { name: 'Knacken' }))
    expect(await screen.findByText(/Schlüssel «WALD»/, undefined, { timeout: 8000 })).toBeTruthy()
  }, 15000)

  it('Enigma knacken mit Crib übernimmt die Einstellung', async () => {
    const plain = 'WETTERBERICHT FUER HEUTE REGEN IM NORDEN'
    const c = enigma(plain, { rotors: ['II', 'I', 'III'], reflector: 'B', rings: [0, 0, 0], positions: [3, 7, 11], plugboard: '' }).output
    await open('#/decoder/enigma?mode=crack&crib=WETTERBERICHT&input=' + encodeURIComponent(c))
    await heading('Enigma')
    fireEvent.click(screen.getByRole('button', { name: 'Knacken starten' }))
    expect(await screen.findByText(/II-I-III · B · DHL/, undefined, { timeout: 15000 })).toBeTruthy()
    expect(output().textContent).toContain(plain)
  }, 30000)
})

describe('Pigpen und Werkbank', () => {
  it('Code-Text einfügen', async () => {
    await open('#/decoder/pigpen?mode=decrypt')
    await heading('Pigpen')
    fireEvent.click(screen.getByText('Code einfügen'))
    fireEvent.change(screen.getByLabelText('Pigpen-Code'), { target: { value: 'g21 g00 / g02.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Übernehmen' }))
    expect(output().textContent).toContain('HA L')
    fireEvent.change(screen.getByLabelText('Pigpen-Code'), { target: { value: 'quatsch' } })
    fireEvent.click(screen.getByRole('button', { name: 'Übernehmen' }))
    expect(screen.getByText('Keine gültigen Codes gefunden.')).toBeTruthy()
  })

  it('Werkbank zeigt Pigpen-Schritte als Symbole', async () => {
    await open('#/workbench?input=AB&steps=' + encodeURIComponent(JSON.stringify([{ op: 'pigpen-encode', p: { variant: 'classic' } }])))
    await heading('Werkbank')
    const result = screen.getByLabelText('Zwischenergebnis')
    expect(result.querySelectorAll('svg.pigpen-glyph')).toHaveLength(2)
    expect(result.textContent).toContain('g00 g01')
  })
})

describe('Graph', () => {
  it('listet Nullstellen, Tiefpunkt und Wertetabelle', async () => {
    await open('#/calc/graph?f=' + encodeURIComponent('x^2-4'))
    await screen.findByRole('heading', { name: 'Besondere Punkte' }, { timeout: 10000 })
    expect(await screen.findByRole('button', { name: /Nullstelle f1 \(−2 \| 0\)/ }, { timeout: 3000 })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Tiefpunkt f1 \(0 \| −4\)/ })).toBeTruthy()
    const table = screen.getByRole('table')
    expect(within(table).getByRole('rowheader', { name: '−5' })).toBeTruthy()
    expect(table.textContent).toContain('21')
  })
})

describe('Erkennung', () => {
  it('Hinweis bei kurzem Text', async () => {
    await open('#/')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'KDOOR ZHOW' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    const card = await screen.findByRole('article', { name: 'Erkennung' }, { timeout: 5000 })
    expect(card.textContent).toContain('Kurzer Text')
  })
})
