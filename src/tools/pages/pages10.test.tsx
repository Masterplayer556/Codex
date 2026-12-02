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

const heading = (name: string) => screen.findByRole('heading', { name, level: 1 }, { timeout: 10000 })
const output = () => screen.getByRole('region', { name: /Ausgabe|Sehr wahrscheinlich|Gefundener Text/ })

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
})
afterEach(cleanup)

describe('Runde 3: neue Tools', () => {
  it('Enigma: Walzen drehen, Lampenfeld, umkehrbar', async () => {
    await open('#/decoder/enigma?input=AAAAA')
    await heading('Enigma')
    expect(output().textContent).toContain('BDZGO')
    expect(screen.getByRole('figure', { name: 'Lampenfeld: O' })).toBeTruthy()
    expect(screen.getByText('Stellung nach dem Text: AAF')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Walze 3 weiter' }))
    expect(screen.getByLabelText('Walze 3: B')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Steckerbrett'), { target: { value: 'AB AC' } })
    expect(screen.getByRole('alert').textContent).toContain('Steckerbrett')
  })

  it('Affin: Formel und Knacken', async () => {
    await open('#/decoder/affine?input=AFFINE%20CIPHER&a=5&b=8')
    await heading('Affine Chiffre')
    expect(output().textContent).toContain('IHHWVC SWFRCP')
    expect(screen.getByText('y = 5·x + 8 mod 26')).toBeTruthy()
  })

  it('Bacon, Polybios mit Schlüssel, Spaltentransposition', async () => {
    await open('#/decoder/bacon?input=Hi')
    await heading('Bacon')
    expect(output().textContent).toContain('AABBB ABAAA')
    cleanup()
    await open('#/decoder/polybius?input=Hallo')
    await heading('Polybios / Klopfcode')
    expect(output().textContent).toContain('23 11 31 31 34')
    cleanup()
    await open('#/decoder/columnar?input=WEAREDISCOVEREDFLEEATONCEQKJEU&key=ZEBRAS')
    await heading('Spaltentransposition')
    expect(output().textContent).toContain('EVLNEACDTKESEAQROFOJDEECUWIREE')
  })

  it('Braille, Buchstabiertafel, Base32', async () => {
    await open('#/convert/braille?input=Hallo')
    await heading('Braille')
    expect(output().textContent).toContain('⠓⠁⠇⠇⠕')
    cleanup()
    await open('#/convert/nato?input=SOS')
    await heading('Buchstabiertafel')
    expect(output().textContent).toContain('Sierra Oscar Sierra')
    cleanup()
    await open('#/convert/base32?input=foobar')
    await heading('Base32')
    expect(output().textContent).toContain('MZXW6YTBOI======')
  })

  it('Hash mit Vergleich', async () => {
    await open('#/convert/hash?input=abc')
    await heading('Hash & Prüfsumme')
    expect(screen.getByText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Vergleichen'), { target: { value: '900150983CD24FB0D6963F7D28E17F72' } })
    expect(screen.getByRole('status').textContent).toContain('MD5')
  })

  it('Zeitstempel', async () => {
    await open('#/convert/timestamp?input=1700000000')
    await heading('Zeitstempel')
    expect(screen.getByText('2023-11-14T22:13:20.000Z')).toBeTruthy()
    expect(screen.getByText('1700000000000')).toBeTruthy()
  })

  it('Spektrogramm: Verstecken zeigt Länge, Finden hat Datei und Mikrofon', async () => {
    await open('#/convert/spectrogram?input=HI')
    await heading('Spektrogramm')
    expect(await screen.findByText(/Länge: 1\.2 s/)).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Finden' }))
    expect(screen.getByRole('button', { name: 'Audiodatei öffnen' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Mit Mikrofon aufnehmen' })).toBeTruthy()
  })
})
