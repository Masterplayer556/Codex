import { describe, expect, it } from 'vitest'
import { translator } from '../i18n/i18n'
import { TOOLS } from './registry'
import { normalize, searchTools } from './search'

const ids = (q: string) => searchTools(q, translator('de')).map((t) => t.id)

describe('Tool-Suche', () => {
  it('findet Tools über Namen und Stichwörter', () => {
    expect(ids('morse')[0]).toBe('morse')
    expect(ids('hex')[0]).toBe('numbers')
    expect(ids('caesar')[0]).toBe('caesar')
    expect(ids('Cäsar')[0]).toBe('caesar')
    expect(ids('ROT13')[0]).toBe('caesar')
    expect(ids('vigenere')[0]).toBe('vigenere')
    expect(ids('base64')[0]).toBe('base64')
  })

  it('findet über Wortanfang (ab 3 Zeichen)', () => {
    expect(ids('mor')).toContain('morse')
    expect(ids('vig')).toContain('vigenere')
    expect(ids('mo')).toEqual([])
  })

  it('findet englische Namen', () => {
    expect(searchTools('roman', translator('en')).map((t) => t.id)).toContain('roman')
    expect(searchTools('number systems', translator('en')).map((t) => t.id)).toContain('numbers')
  })

  it('Geheimtexte und lange Eingaben sind keine Tool-Suche', () => {
    expect(ids('KDOOR ZHOW')).toEqual([])
    expect(ids('SGFsbG8=')).toEqual([])
    expect(ids('.... .- .-.. .-.. ---')).toEqual([])
    expect(ids('das ist ein langer satz mit morse drin')).toEqual([])
  })

  it('normalize entfernt Akzente und Leerraum', () => {
    expect(normalize('  Vigenère  ')).toBe('vigenere')
  })

  it('jedes Tool ist über seine ID auffindbar', () => {
    for (const tool of TOOLS) expect(ids(tool.id)).toContain(tool.id)
  })
})
