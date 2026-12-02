import { describe, expect, it } from 'vitest'
import { armsToChar, armVector, SEMAPHORE, textToSemaphore } from './semaphore'

describe('Winkeralphabet', () => {
  it('alle 26 Buchstaben mit verschiedenen Stellungen', () => {
    const keys = Object.values(SEMAPHORE).map(([a, b]) => `${a}${b}`)
    expect(Object.keys(SEMAPHORE)).toHaveLength(26)
    expect(new Set(keys).size).toBe(26)
    for (const [c, [a, b]] of Object.entries(SEMAPHORE)) expect(armsToChar(b, a)).toBe(c)
  })

  it('bekannte Zeichen: R waagrecht, U wie ein V, N und D (Friedenszeichen)', () => {
    expect(SEMAPHORE.R).toEqual([2, 6])
    expect(SEMAPHORE.U).toEqual([3, 5])
    expect(SEMAPHORE.N).toEqual([1, 7])
    expect(SEMAPHORE.D).toEqual([0, 4])
    const [x, y] = armVector(2)
    expect(Math.round(x)).toBe(-1)
    expect(Math.round(y)).toBe(0)
  })

  it('Text mit Ziffern', () => {
    const s = textToSemaphore('Ab 12 Uhr')
    expect(s.map((x) => (x.kind === 'letter' ? x.char : x.kind))).toEqual(['A', 'B', 'space', 'numeral', '1', '2', 'space', 'J', 'U', 'H', 'R'])
  })
})
