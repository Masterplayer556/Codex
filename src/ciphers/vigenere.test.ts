import { describe, expect, it } from 'vitest'
import { columnIoc, reduceKey, vigenereCrack, vigenereDecrypt, vigenereEncrypt } from './vigenere'

const latin = { umlaut: 'without' as const }

const DE =
  'Die Kryptographie beschäftigt sich mit der Verschlüsselung von Informationen. Schon im alten Rom nutzte man einfache Verfahren, ' +
  'um Nachrichten vor neugierigen Blicken zu schützen. Später entwickelten Mathematiker immer bessere Methoden, und heute ' +
  'sichern sie fast jede Verbindung im Internet.'
const EN =
  'Cryptography is the practice of protecting information by transforming it into an unreadable format. Only those who ' +
  'possess the secret key can decipher the message. Throughout history, armies and diplomats have relied on ciphers ' +
  'to keep their plans hidden from the enemy.'

describe('Vigenère', () => {
  it('Lehrbuch-Beispiel: ATTACKATDAWN mit LEMON → LXFOPVEFRNHR', () => {
    expect(vigenereEncrypt('ATTACKATDAWN', { ...latin, key: 'LEMON' })).toBe('LXFOPVEFRNHR')
    expect(vigenereDecrypt('LXFOPVEFRNHR', { ...latin, key: 'LEMON' })).toBe('ATTACKATDAWN')
  })

  it('Schreibweise und Satzzeichen bleiben, Schlüssel läuft nur über Buchstaben', () => {
    expect(vigenereEncrypt('Attack at dawn!', { ...latin, key: 'lemon' })).toBe('Lxfopv ef rnhr!')
  })

  it('leerer Schlüssel ändert nichts', () => {
    expect(vigenereEncrypt('HALLO', { ...latin, key: '' })).toBe('HALLO')
    expect(vigenereEncrypt('HALLO', { ...latin, key: '123' })).toBe('HALLO')
  })

  it('Umlautmodus «ohne» und «mit»', () => {
    expect(vigenereEncrypt('Öl', { umlaut: 'without', key: 'B' })).toBe('Pfm')
    const o = { umlaut: 'with' as const, key: 'Schlüssel' }
    const enc = vigenereEncrypt('Grüße aus Zürich', o)
    expect(vigenereDecrypt(enc, o)).toBe('Grüße aus Zürich')
  })

  it('reduceKey kürzt Wiederholungen', () => {
    expect(reduceKey([1, 2, 1, 2])).toEqual([1, 2])
    expect(reduceKey([1, 2, 3])).toEqual([1, 2, 3])
  })

  it('Koinzidenzindex: Klartext deutlich höher als Zufall', () => {
    const letters = [...DE.toUpperCase().replace(/[^A-Z]/g, '')].map((c) => c.charCodeAt(0) - 65)
    expect(columnIoc(letters, 1, 26)).toBeGreaterThan(0.06)
  })

  it('zu kurzer Text wird klar gemeldet', () => {
    const r = vigenereCrack('LXFOPVEFRNHR', latin)
    expect(r.status).toBe('tooShort')
  })

  for (const [lang, text] of [
    ['de', DE],
    ['en', EN],
  ] as const) {
    for (const key of ['KEY', 'LEMON', 'GEHEIM', 'SCHLUESSEL']) {
      it(`Knacken ${lang.toUpperCase()} mit Schlüssel ${key}`, () => {
        const r = vigenereCrack(vigenereEncrypt(text, { ...latin, key }), latin)
        expect(r.status).toBe('ok')
        if (r.status !== 'ok') return
        expect(r.candidates[0].key).toBe(key)
        expect(r.candidates[0].lang).toBe(lang)
        expect(r.candidates[0].text).toBe(vigenereDecrypt(vigenereEncrypt(text, { ...latin, key }), { ...latin, key }))
      })
    }
  }
})
