import { describe, expect, it } from 'vitest'
import { railFenceCrack, railFenceDecrypt, railFenceEncrypt } from './railfence'


describe('Gartenzaun mit Versatz', () => {
  it('hin und zurück, und Knacken findet den Versatz', () => {
    const plain = 'Wir treffen uns morgen frueh am alten Bahnhof neben der Uhr'
    for (const offset of [0, 1, 3, 5]) {
      const c = railFenceEncrypt(plain, { rails: 4, offset })
      expect(railFenceDecrypt(c, { rails: 4, offset })).toBe(plain)
    }
    const c = railFenceEncrypt(plain, { rails: 4, offset: 3 })
    // Mit Versatz ergeben manche Einstellungen denselben Text, nur rotiert («hrWir treffen …»): Lösung unter den ersten 3
    const top = railFenceCrack(c, false, true).slice(0, 3)
    expect(top.some((x) => x.rails === 4 && x.offset === 3 && x.text === plain)).toBe(true)
  })
})
