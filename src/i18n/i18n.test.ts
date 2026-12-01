import { describe, expect, it } from 'vitest'
import { de } from './de'
import { en } from './en'
import { translator } from './i18n'
import { defaultLang } from '../settings/settings'

describe('Übersetzungen', () => {
  it('EN hat genau die gleichen Schlüssel wie DE', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(de).sort())
  })

  it('keine leeren Texte', () => {
    for (const v of [...Object.values(de), ...Object.values(en)]) expect(v.trim()).not.toBe('')
  })

  it('setzt Platzhalter ein', () => {
    expect(translator('de')('soon.stage', { n: 4 })).toBe('Dieses Tool kommt in Etappe 4.')
    expect(translator('en')('soon.stage', { n: 4 })).toBe('This tool arrives in stage 4.')
  })

  it('Standardsprache folgt dem Gerät', () => {
    expect(defaultLang(['de-CH', 'en'])).toBe('de')
    expect(defaultLang(['en-US'])).toBe('en')
    expect(defaultLang(['fr-CH'])).toBe('de')
    expect(defaultLang([])).toBe('de')
  })
})
