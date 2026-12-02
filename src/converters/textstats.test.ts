import { describe, expect, it } from 'vitest'
import { textStats } from './textstats'

describe('Text-Statistik', () => {
  it('zählt richtig', () => {
    const s = textStats('Hallo Welt! Wie geht es dir?\nMir geht es gut, danke. 42 Katzen.')
    expect(s.words).toBe(13)
    expect(s.sentences).toBe(4)
    expect(s.lines).toBe(2)
    expect(s.digits).toBe(2)
    expect(s.topWords[0]).toEqual({ word: 'es', count: 2 })
    expect(s.chars).toBe(63)
  })

  it('Koinzidenzindex: Klartext höher als Zufall', () => {
    const plain = textStats('Der Koinzidenzindex zeigt, ob ein Text aus einer echten Sprache stammt oder gleichmaessig verteilt ist.').ioc
    const rnd = textStats('QWERTZUIOPASDFGHJKLYXCVBNMMNBVCXYLKJHGFDSAPOIUZTREWQ').ioc
    expect(plain).toBeGreaterThan(0.06)
    expect(rnd).toBeLessThan(0.045)
  })

  it('leerer Text', () => {
    expect(textStats('').words).toBe(0)
    expect(textStats('').sentences).toBe(0)
  })
})
