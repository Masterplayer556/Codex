import { describe, expect, it } from 'vitest'
import { looksLikeMorse, morseTimeline, morseToText, textToMorse, timelineDuration, unitMs } from './morse'

describe('Morse', () => {
  it('SOS und Wörter', () => {
    expect(textToMorse('SOS').code).toBe('... --- ...')
    expect(textToMorse('Hallo Welt').code).toBe('.... .- .-.. .-.. --- / .-- . .-.. -')
    expect(morseToText('.... .- .-.. .-.. --- / .-- . .-.. -')).toBe('HALLO WELT')
  })

  it('Ziffern und Satzzeichen', () => {
    expect(textToMorse('2026').code).toBe('..--- ----- ..--- -....')
    expect(textToMorse('Hi!').code).toBe('.... .. -.-.--')
    expect(textToMorse('a@b.ch').code).toBe('.- .--.-. -... .-.-.- -.-. ....')
    expect(morseToText('..--.. .-.-.- --..--')).toBe('?.,')
  })

  it('Umlaute «mit» und «ohne»', () => {
    expect(textToMorse('Öl', 'with').code).toBe('---. .-..')
    expect(textToMorse('Öl', 'without').code).toBe('--- . .-..')
    expect(textToMorse('Grüße', 'with').code).toBe('--. .-. ..-- ...--.. .')
    expect(morseToText('.-.- ---. ..--')).toBe('ÄÖÜ')
  })

  it('verschiedene Schreibweisen von Punkt und Strich', () => {
    expect(morseToText('··· −−− ···')).toBe('SOS')
    expect(morseToText('...   ---   ...')).toBe('S O S')
    expect(morseToText('... | ---')).toBe('S O')
  })

  it('unbekannte Codes und Zeichen', () => {
    expect(morseToText('...... .-')).toBe('#A')
    expect(textToMorse('A~B')).toEqual({ code: '.- -...', unknown: ['~'] })
  })

  it('erkennt Morse-Eingaben', () => {
    expect(looksLikeMorse('... --- ...')).toBe(true)
    expect(looksLikeMorse('SOS')).toBe(false)
  })

  it('Zeitplan nach PARIS-Norm: PARIS = 50 Einheiten (inkl. Wortpause)', () => {
    expect(unitMs(20)).toBe(60)
    const t = morseTimeline(textToMorse('PARIS PARIS').code, 20)
    // zweimal PARIS = 43 + 7 + 43 Einheiten (ohne Schluss-Pause)
    expect(timelineDuration(t)).toBeCloseTo(93 * 60)
    expect(morseTimeline('.-', 10)).toEqual([
      { on: true, ms: 120 },
      { on: false, ms: 120 },
      { on: true, ms: 360 },
    ])
  })
})
