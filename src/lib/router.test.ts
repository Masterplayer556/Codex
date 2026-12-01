import { describe, expect, it } from 'vitest'
import { href, parseHash } from './router'

describe('parseHash', () => {
  it('leerer Hash ist die Startseite', () => {
    expect(parseHash('').path).toBe('/')
    expect(parseHash('#').segments).toEqual([])
    expect(parseHash('#/').path).toBe('/')
  })

  it('zerlegt Pfad und Query', () => {
    const r = parseHash('#/decoder/caesar?shift=3&mode=enc')
    expect(r.path).toBe('/decoder/caesar')
    expect(r.segments).toEqual(['decoder', 'caesar'])
    expect(r.query.get('shift')).toBe('3')
    expect(r.query.get('mode')).toBe('enc')
  })

  it('normalisiert doppelte und abschliessende Schrägstriche', () => {
    expect(parseHash('#//decoder//caesar/').path).toBe('/decoder/caesar')
  })
})

describe('href', () => {
  it('baut Hash-Links', () => {
    expect(href('/')).toBe('#/')
    expect(href('/decoder/caesar', { input: 'KDOOR ZHOW' })).toBe('#/decoder/caesar?input=KDOOR+ZHOW')
  })
})
