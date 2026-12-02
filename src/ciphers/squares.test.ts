import { describe, expect, it } from 'vitest'
import { adfgvxDecrypt, adfgvxEncrypt } from './adfgvx'
import { bifidDecrypt, bifidEncrypt } from './bifid'
import { foursquareDecrypt, foursquareEncrypt } from './foursquare'
import { nihilistDecrypt, nihilistEncrypt } from './nihilist'
import { trifidDecrypt, trifidEncrypt } from './trifid'

describe('Quadrat-Verfahren', () => {
  it('Bifid (Wikipedia-Beispiel)', () => {
    const o = { key: 'BGWKZQPNDSIOAXEFCLUMTHYVR', period: 0 }
    expect(bifidEncrypt('FLEE AT ONCE', o)).toBe('UAEO LW RINS')
    expect(bifidDecrypt('UAEO LW RINS', o)).toBe('FLEE AT ONCE')
    const p = { key: 'GEHEIM', period: 5 }
    expect(bifidDecrypt(bifidEncrypt('Treffpunkt morgen um acht', p), p)).toBe('TREFFPUNKT MORGEN UM ACHT')
  })

  it('Trifid (Wikipedia-Beispiel)', () => {
    const o = { key: 'FELIX MARIE DELASTELLE', period: 5 }
    expect(trifidEncrypt('AIDETOILECIELTAIDERA', o)).toBe('FMJFVOISSUFTFPUFEQQC')
    expect(trifidDecrypt('FMJFVOISSUFTFPUFEQQC', o)).toBe('AIDETOILECIELTAIDERA')
  })

  it('Vierquadrat (Wikipedia-Beispiel, ohne Q)', () => {
    const o = { key1: 'EXAMPLE', key2: 'KEYWORD', merge: 'q' as const }
    expect(foursquareEncrypt('help me obi wan kenobi', o)).toBe('FYGM KYHO BXMF KKKI MD')
    expect(foursquareDecrypt('FYGM KYHO BXMF KKKI MD', o)).toBe('HELPMEOBIWANKENOBI')
  })

  it('Nihilist (Wikipedia-Beispiel)', () => {
    const o = { squareKey: 'ZEBRAS', key: 'RUSSIAN' }
    expect(nihilistEncrypt('DYNAMITE WINTER', o).startsWith('37 106 62 36 67 47 86 26 104 53 62 77')).toBe(true)
    expect(nihilistDecrypt(nihilistEncrypt('DYNAMITE WINTER PALACE', o), o)).toBe('DYNAMITEWINTERPALACE')
    expect(nihilistDecrypt('12 99', o)).toBeNull()
  })

  it('ADFGVX und ADFGX (Wikipedia-Beispiele)', () => {
    const v = { variant: 'adfgvx' as const, squareKey: 'NA1C3H8TB2OME5WRPD4F6G7I9J0KLQSUVXYZ', key: 'PRIVACY' }
    expect(adfgvxEncrypt('ATTACK AT 1200AM', v)).toBe('DGDDD AGDDG AFADD FDADV DVFAA DVX')
    expect(adfgvxDecrypt('DGDDD AGDDG AFADD FDADV DVFAA DVX', v)).toBe('ATTACKAT1200AM')
    const x = { variant: 'adfgx' as const, squareKey: 'BTALPDHOZKQFVSNGICUXMREWY', key: 'CARGO' }
    const cx = adfgvxEncrypt('ATTACK AT ONCE', x)
    expect(cx.replace(/ /g, '')).toHaveLength(24)
    expect(adfgvxDecrypt(cx, x)).toBe('ATTACKATONCE')
    expect(adfgvxDecrypt('ABC', x)).toBeNull()
  })
})
