import { describe, expect, it } from 'vitest'
import { contrast, convertColors, formatColor, parseColor } from './colors'

describe('Farben', () => {
  it('liest verschiedene Formate', () => {
    expect(parseColor('#39E6A1')).toEqual({ r: 57, g: 230, b: 161, a: 1 })
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(parseColor('rgb(255, 0, 128)')).toEqual({ r: 255, g: 0, b: 128, a: 1 })
    expect(parseColor('255 0 128')).toEqual({ r: 255, g: 0, b: 128, a: 1 })
    expect(parseColor('hsl(120, 100%, 25%)')).toEqual({ r: 0, g: 128, b: 0, a: 1 })
    expect(parseColor('cmyk(0%, 100%, 100%, 0%)')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    expect(parseColor('Orange')).toEqual({ r: 255, g: 165, b: 0, a: 1 })
    expect(parseColor('rot')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    expect(parseColor('#12345')).toBeNull()
    expect(parseColor('rgb(300, 0, 0)')).toBeNull()
  })

  it('schreibt alle Formate', () => {
    const c = parseColor('#39E6A1')!
    expect(formatColor(c, 'hex')).toBe('#39E6A1')
    expect(formatColor(c, 'rgb')).toBe('rgb(57, 230, 161)')
    expect(formatColor(c, 'hsl')).toBe('hsl(156, 78%, 56%)')
    expect(formatColor(c, 'hsv')).toBe('hsv(156, 75%, 90%)')
    expect(formatColor(c, 'cmyk')).toBe('cmyk(75%, 0%, 30%, 10%)')
    expect(formatColor(parseColor('#ff0000')!, 'name')).toBe('red')
    expect(formatColor(parseColor('#fe0101')!, 'name')).toBe('≈ red')
    expect(formatColor(parseColor('rgba(0,0,0,0.5)')!, 'hex')).toBe('#00000080')
  })

  it('Kontrast und Zeilen', () => {
    expect(contrast(parseColor('#000')!).white).toBe(21)
    expect(convertColors('#ff0000\nquatsch', 'rgb')).toBe('rgb(255, 0, 0)\n? quatsch')
  })
})
