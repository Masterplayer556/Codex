import { describe, expect, it } from 'vitest'
import { bitLength, formatInBase, parseInBase, withPrefix } from './numbers'

describe('Zahlensysteme', () => {
  it('255 ↔ 0xFF ↔ 1111 1111', () => {
    expect(parseInBase('255', 10)).toBe(255n)
    expect(formatInBase(255n, 16)).toBe('FF')
    expect(withPrefix(255n, 16)).toBe('0xFF')
    expect(formatInBase(255n, 2)).toBe('1111 1111')
    expect(parseInBase('0xFF', 16)).toBe(255n)
    expect(parseInBase('1111 1111', 2)).toBe(255n)
    expect(formatInBase(255n, 8)).toBe('377')
  })

  it('Präfixe, Trennzeichen und Kleinbuchstaben', () => {
    expect(parseInBase('0b1010', 2)).toBe(10n)
    expect(parseInBase('0o17', 8)).toBe(15n)
    expect(parseInBase('ff_ff', 16)).toBe(65535n)
    expect(parseInBase("1'000'000", 10)).toBe(1000000n)
    expect(parseInBase('#1a', 16)).toBe(26n)
  })

  it('ungültige Eingaben', () => {
    expect(parseInBase('102', 2)).toBeNull()
    expect(parseInBase('8', 8)).toBeNull()
    expect(parseInBase('g', 16)).toBeNull()
    expect(parseInBase('', 10)).toBeNull()
    expect(parseInBase('-', 10)).toBeNull()
  })

  it('Formatierung: Schweizer Tausendertrennung, Binär aufgefüllt', () => {
    expect(formatInBase(1000000n, 10)).toBe("1'000'000")
    expect(formatInBase(5n, 2)).toBe('0101')
    expect(formatInBase(0n, 2)).toBe('0000')
  })

  it('negative und sehr grosse Zahlen', () => {
    expect(formatInBase(-255n, 16)).toBe('-FF')
    expect(withPrefix(-255n, 16)).toBe('-0xFF')
    const big = 2n ** 100n
    expect(formatInBase(big, 16)).toBe('1' + '0'.repeat(25))
    expect(parseInBase(formatInBase(big, 2), 2)).toBe(big)
    expect(bitLength(255n)).toBe(8)
  })
})
