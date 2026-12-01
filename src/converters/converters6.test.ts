import { describe, expect, it } from 'vitest'
import { base64Decode, base64Encode } from './base64'
import { codesToText, textToCodes } from './charcodes'
import { goertzel, ToneGate } from './goertzel'
import { MorseKeyer } from './keyer'
import { fromRoman, toRoman } from './roman'
import { convertUnit } from './units'
import { urlDecode, urlEncode } from './url'

describe('Base64', () => {
  it('Hallo ↔ SGFsbG8=', () => {
    expect(base64Encode('Hallo')).toBe('SGFsbG8=')
    expect(base64Decode('SGFsbG8=')).toBe('Hallo')
  })
  it('UTF-8 und URL-sichere Variante', () => {
    expect(base64Encode('Grüße')).toBe('R3LDvMOfZQ==')
    expect(base64Decode('R3LDvMOfZQ')).toBe('Grüße')
    expect(base64Encode('??>', 'standard')).toBe('Pz8+')
    expect(base64Encode('??>', 'url')).toBe('Pz8-')
    expect(base64Decode('Pz8-')).toBe('??>')
  })
  it('ungültige Eingaben', () => {
    expect(() => base64Decode('S$')).toThrow()
    expect(() => base64Decode('SGFsb')).toThrow()
  })
})

describe('URL-Encoding', () => {
  it('Komponente und ganze URL', () => {
    expect(urlEncode('Grüße & Küsse')).toBe('Gr%C3%BC%C3%9Fe%20%26%20K%C3%BCsse')
    expect(urlEncode('https://a.ch/a b?x=1&y=ü', 'full')).toBe('https://a.ch/a%20b?x=1&y=%C3%BC')
    expect(urlDecode('Gr%C3%BC%C3%9Fe+%26')).toBe('Grüße &')
    expect(urlDecode('a+b', false)).toBe('a+b')
    expect(() => urlDecode('%E0%A4%A')).toThrow()
  })
})

describe('Text ↔ ASCII/Unicode', () => {
  it('Hallo als Dezimal, Hex, Binär', () => {
    expect(textToCodes('Hallo')).toBe('72 97 108 108 111')
    expect(textToCodes('Hallo', 'hex')).toBe('48 61 6C 6C 6F')
    expect(textToCodes('Hi', 'bin')).toBe('01001000 01101001')
    expect(codesToText('72 97 108 108 111')).toBe('Hallo')
    expect(codesToText('0x48, 0x69', 'hex')).toBe('Hi')
    expect(codesToText('01001000 01101001', 'bin')).toBe('Hi')
  })
  it('Codepunkte vs. UTF-8-Bytes', () => {
    expect(textToCodes('ä')).toBe('228')
    expect(textToCodes('ä', 'hex', 'utf8')).toBe('C3 A4')
    expect(textToCodes('€', 'hex')).toBe('20AC')
    expect(textToCodes('😀')).toBe('128512')
    expect(codesToText('C3 A4', 'hex', 'utf8')).toBe('ä')
    expect(codesToText('U+20AC', 'hex')).toBe('€')
    expect(() => codesToText('12x')).toThrow()
  })
})

describe('Römische Zahlen', () => {
  it('bekannte Werte', () => {
    expect(toRoman(1994)).toBe('MCMXCIV')
    expect(toRoman(2026)).toBe('MMXXVI')
    expect(toRoman(3999)).toBe('MMMCMXCIX')
    expect(toRoman(4)).toBe('IV')
    expect(fromRoman('MCMXCIV')).toBe(1994)
    expect(fromRoman('mmxxvi')).toBe(2026)
  })
  it('alle Werte 1–3999 hin und zurück', () => {
    for (let n = 1; n <= 3999; n++) expect(fromRoman(toRoman(n))).toBe(n)
  })
  it('ungültig', () => {
    expect(() => toRoman(0)).toThrow()
    expect(() => toRoman(4000)).toThrow()
    expect(() => fromRoman('IIII')).toThrow()
    expect(() => fromRoman('IC')).toThrow()
    expect(() => fromRoman('ABC')).toThrow()
  })
})

describe('Einheiten', () => {
  const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 9)
  it('Länge, Gewicht, Fläche, Volumen', () => {
    close(convertUnit(1, 'mi', 'km'), 1.609344)
    close(convertUnit(1, 'in', 'cm'), 2.54)
    close(convertUnit(1, 'lb', 'g'), 453.59237)
    close(convertUnit(1, 'ha', 'm²'), 10000)
    close(convertUnit(1, 'gal', 'l'), 3.785411784)
  })
  it('Temperatur', () => {
    close(convertUnit(100, '°C', '°F'), 212)
    close(convertUnit(32, '°F', '°C'), 0)
    close(convertUnit(0, 'K', '°C'), -273.15)
    close(convertUnit(-40, '°C', '°F'), -40)
  })
  it('Geschwindigkeit, Daten, Zeit', () => {
    close(convertUnit(100, 'km/h', 'm/s'), 27.777777777777)
    close(convertUnit(1, 'kn', 'km/h'), 1.852)
    close(convertUnit(1, 'MiB', 'MB'), 1.048576)
    close(convertUnit(1, 'GB', 'MiB'), 953.67431640625)
    close(convertUnit(100, 'Mbit', 'MB'), 12.5)
    close(convertUnit(1, 'h', 's'), 3600)
    close(convertUnit(1, 'yr', 'd'), 365.25)
  })
  it('verschiedene Kategorien sind ein Fehler', () => {
    expect(() => convertUnit(1, 'm', 'kg')).toThrow()
  })
})

describe('Morse tippen (Keyer)', () => {
  /** Simuliert Tippen: Punkt = dot ms, Strich = 3·dot, Pausen nach Norm */
  function type(k: MorseKeyer, code: string, dot: number, start = 0): number {
    let t = start
    for (const ch of code) {
      if (ch === '.' || ch === '-') {
        k.down(t)
        t += ch === '.' ? dot : 3 * dot
        k.up(t)
        t += dot
      } else if (ch === ' ') {
        t += 2 * dot
        k.tick(t)
      } else if (ch === '/') {
        t += 4 * dot
        k.tick(t)
      }
    }
    t += 8 * dot
    k.tick(t)
    return t
  }

  it('erkennt SOS bei passendem Tempo', () => {
    const k = new MorseKeyer(100)
    type(k, '... --- ...', 100)
    expect(k.text()).toBe('SOS')
  })

  it('passt sich an ein schnelleres Tempo an', () => {
    const k = new MorseKeyer(150)
    type(k, '.... . .-.. .-.. --- / .-- . .-.. -', 70)
    expect(k.text()).toBe('HELLO WELT')
    expect(k.state().dotMs).toBeLessThan(110)
  })

  it('passt sich an langsameres Tippen an (Start mit Punkten)', () => {
    const k = new MorseKeyer(60)
    type(k, '... --- ...', 150)
    expect(k.text()).toBe('SOS')
  })

  it('verträgt unregelmässiges Tippen (±25 %)', () => {
    const k = new MorseKeyer(100)
    let t = 0
    const seq = [['.', 90], ['-', 330], ['.', 110], ['.', 95]] as const // L = .-..
    for (const [, d] of seq) {
      k.down(t)
      t += d
      k.up(t)
      t += 100
    }
    t += 400
    k.tick(t)
    expect(k.text()).toBe('L')
  })
})

describe('Tonerkennung', () => {
  const rate = 48000
  const tone = (freq: number, n = 512, amp = 0.5) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * freq * i) / rate))

  it('Goertzel findet die richtige Frequenz', () => {
    const s = tone(750)
    expect(goertzel(s, rate, 750)).toBeGreaterThan(0.3)
    expect(goertzel(s, rate, 450)).toBeLessThan(0.05)
    // Nachbarfrequenzen schwächer als die richtige (Block wie im Worklet: 512)
    const b = tone(750, 512)
    expect(goertzel(b, rate, 750)).toBeGreaterThan(goertzel(b, rate, 700))
    expect(goertzel(b, rate, 750)).toBeGreaterThan(goertzel(b, rate, 800))
  })

  it('Rauschen allein schaltet nie ein', () => {
    const g = new ToneGate()
    let seed = 1
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    let changes = 0
    for (let i = 0; i < 2000; i++) if (g.push(0.001 + rnd() * 0.004)) changes++
    expect(changes).toBe(0)
  })

  it('schnelle Töne mit kurzen Pausen und Randblöcken (Regression: Rauschmass stieg an)', () => {
    const g = new ToneGate(10)
    let ons = 0
    for (let i = 0; i < 20; i++) g.push(0.002)
    for (let i = 0; i < 30; i++) {
      for (const l of [0.2, 0.5, 0.5, 0.5, 0.5, 0.5, 0.04, 0.002, 0.003, 0.002, 0.002, 0.001]) if (g.push(l) && g.on) ons++
    }
    expect(ons).toBe(30)
  })

  it('Schwelle schaltet bei Ton ein und bei Stille aus', () => {
    const g = new ToneGate()
    const events: boolean[] = []
    const feed = (level: number, n: number) => {
      for (let i = 0; i < n; i++) if (g.push(level)) events.push(g.on)
    }
    feed(0.001, 50)
    feed(0.3, 20)
    feed(0.001, 20)
    feed(0.3, 20)
    expect(events).toEqual([true, false, true])
  })
})
