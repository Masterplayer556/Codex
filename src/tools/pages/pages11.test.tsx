import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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
const output = () => screen.getAllByRole('region', { name: /Ausgabe/ })[0]
const enc = encodeURIComponent

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
})
afterEach(cleanup)

describe('Runde 4: neue Tools', () => {
  it('ROT47 und ROT18', async () => {
    await open('#/decoder/rot47?input=' + enc('Hallo Welt 2026!'))
    await heading('ROT47 / ROT18')
    expect(output().textContent).toContain('w2==@ (6=E a_ae')
    fireEvent.click(screen.getByRole('radio', { name: 'ROT18' }))
    expect(output().textContent).toContain('Unyyb Jryg 7571!')
  })

  it('Bifid mit Quadrat-Anzeige', async () => {
    await open('#/decoder/bifid?input=' + enc('FLEE AT ONCE') + '&key=BGWKZQPNDSIOAXEFCLUMTHYVR')
    await heading('Bifid')
    expect(output().textContent).toContain('UAEO LW RINS')
    expect(screen.getByRole('figure', { name: /Schlüsselquadrat: B G W K Z/ })).toBeTruthy()
  })

  it('Trifid, Vierquadrat, Nihilist', async () => {
    await open('#/decoder/trifid?input=AIDETOILECIELTAIDERA&key=' + enc('FELIX MARIE DELASTELLE'))
    await heading('Trifid')
    expect(output().textContent).toContain('FMJFVOISSUFTFPUFEQQC')
    cleanup()
    await open('#/decoder/foursquare?input=' + enc('help me obi wan kenobi') + '&key1=EXAMPLE&key2=KEYWORD&merge=q')
    await heading('Vierquadrat')
    expect(output().textContent).toContain('FYGM KYHO BXMF KKKI MD')
    cleanup()
    await open('#/decoder/nihilist?mode=decrypt&input=' + enc('37 106 62 36 67') + '&squareKey=ZEBRAS&key=RUSSIAN')
    await heading('Nihilisten-Chiffre')
    expect(output().textContent).toContain('DYNAM')
    expect(screen.getByText(/R = 14/)).toBeTruthy()
  })

  it('ADFGVX: Fehler bei falschen Buchstaben', async () => {
    await open('#/decoder/adfgvx?mode=decrypt&input=ABC&squareKey=GEHEIM&key=ANGRIFF')
    await heading('ADFGVX / ADFGX')
    expect((await screen.findByRole('alert')).textContent).toContain('A D F G (V) X')
  })

  it('Gartenzaun mit Versatz', async () => {
    await open('#/decoder/railfence?input=' + enc('WIR TREFFEN UNS') + '&rails=3&offset=2')
    await heading('Gartenzaun (Rail Fence)')
    expect(screen.getByText(/Versatz 2/)).toBeTruthy()
  })

  it('Zahlwörter in beide Richtungen', async () => {
    await open('#/convert/numberwords?input=' + enc('Ich habe 1234 Ideen'))
    await heading('Zahlwörter')
    expect(output().textContent).toContain('eintausendzweihundertvierunddreissig')
    fireEvent.click(screen.getByRole('radio', { name: 'Wörter → Zahl' }))
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: 'zweihundertvierzig Gäste' } })
    expect(output().textContent).toContain('240 Gäste')
  })

  it('Farben: alle Formate und Kontrast', async () => {
    await open('#/convert/color?input=' + enc('#FF0000'))
    await heading('Farben')
    expect(output().textContent).toContain('rgb(255, 0, 0)')
    const all = screen.getByRole('region', { name: 'Alle Formate' })
    expect(within(all).getByText('hsl(0, 100%, 50%)')).toBeTruthy()
    expect(within(all).getByText('red')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: 'quatsch' } })
    expect(screen.getByRole('alert').textContent).toContain('Unbekannte Farbe')
  })

  it('Text-Statistik', async () => {
    await open('#/convert/textstats?input=' + enc('Hallo Welt. Hallo Codex!'))
    await heading('Text-Statistik')
    const row = screen.getByRole('rowheader', { name: 'Wörter' }).closest('tr')!
    expect(row.textContent).toContain('4')
    expect(screen.getByRole('region', { name: 'Häufigste Wörter' }).textContent).toContain('hallo')
  })

  it('T9: Text zu Tasten und zurück mit Wörterbuch', async () => {
    await open('#/convert/t9?input=' + enc('Hallo Welt'))
    await heading('Handy-Tastatur (T9)')
    expect(output().textContent).toContain('42556 9358')
    fireEvent.click(screen.getByRole('radio', { name: 'Tasten → Text' }))
    fireEvent.change(screen.getByLabelText('Eingabe'), { target: { value: '' } })
    for (const k of ['4 ghi', '6 mno', '6 mno', '3 def']) fireEvent.click(screen.getByRole('button', { name: k }))
    const words = await screen.findByRole('region', { name: 'Wörter' }, { timeout: 5000 })
    const chip = within(words).getAllByRole('button')[0]
    const first = chip.textContent
    fireEvent.click(chip)
    expect(chip.textContent).not.toBe(first)
    expect(['good', 'home', 'gone', 'hood']).toContain(chip.textContent!.replace(/\d+\/\d+$/, ''))
  })

  it('Winkeralphabet: Flaggen zeigen und ablesen', async () => {
    await open('#/convert/semaphore?input=SOS')
    await heading('Winkeralphabet')
    expect(screen.getByRole('figure', { name: 'Winkeralphabet: SOS' })).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Flaggen → Text' }))
    for (const c of ['C', 'O', 'D', 'E', 'X']) fireEvent.click(screen.getByRole('button', { name: c }))
    expect(output().textContent).toContain('CODEX')
  })

  it('Morse mit eigenen Zeichen', async () => {
    await open('#/convert/morse?input=SOS&mode=toMorse')
    await heading('Morse')
    fireEvent.click(screen.getByRole('button', { name: '0 1' }))
    expect(output().textContent).toContain('000 111 000')
  })

  it('Bild-Steganografie und QR-Code zeigen ihre Bedienung', async () => {
    await open('#/convert/stego')
    await heading('Bild-Steganografie')
    expect(screen.getByRole('button', { name: 'Bild wählen' })).toBeTruthy()
    cleanup()
    await open('#/convert/qr?mode=read')
    await heading('QR-Code')
    expect(screen.getByRole('button', { name: 'Mit Kamera scannen' })).toBeTruthy()
  })
})

describe('Runde 5', () => {
  it('Substitution: verschlüsseln, Zuordnung tauschen', async () => {
    await open('#/decoder/substitution?input=' + enc('Hallo Welt') + '&key=QWERTZUIOPASDFGHJKLYXCVBNM')
    await heading('Substitution')
    expect(output().textContent).toContain('Iqssg Vtsy')
    fireEvent.click(screen.getByRole('button', { name: 'A wird zu Q' }))
    fireEvent.click(screen.getByRole('button', { name: 'B wird zu W' }))
    expect(output().textContent).toContain('Iwssg Vtsy')
  })

  it('Koordinaten: Geocaching → alle Formate', async () => {
    await open('#/convert/coords?input=' + enc('N 47° 22.691 E 008° 32.412') + '&format=lv95')
    await heading('Koordinaten')
    expect(screen.getByText('Erkannt: Grad und Dezimalminuten (Geocaching)')).toBeTruthy()
    expect(output().textContent).toMatch(/2.683.\d{3} \/ 1.248.\d{3}/)
    const all = screen.getByRole('region', { name: 'Alle Formate' })
    expect(within(all).getByText('47.378183, 8.540200')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Distanz (m)'), { target: { value: '1000' } })
    fireEvent.change(screen.getByLabelText('Richtung (Grad, 0 = Nord)'), { target: { value: '0' } })
    expect(screen.getByText(/^2.683.\d{3} \/ 1.249.\d{3}$/)).toBeTruthy()
  })
})
