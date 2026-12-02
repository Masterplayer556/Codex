import { describe, expect, it } from 'vitest'
import { calculate, type CalcOptions } from './engine'
import { decimalToFraction, exactForm } from './exact'
import { formatNumber } from './format'
import { preprocess } from './preprocess'

const deg: CalcOptions = { angle: 'deg' }
const rad: CalcOptions = { angle: 'rad' }
const show = (s: string, o = deg) => {
  const r = calculate(s, o)
  return r.ok ? r.display : `ERR:${r.error}`
}
const exact = async (s: string, o = deg) => {
  const r = calculate(s, o)
  const e = await exactForm(s, { ...o, numeric: r.ok ? r.numeric : null })
  return e?.display ?? null
}

describe('Zahlenformat', () => {
  it('10 signifikante Stellen, Schweizer Tausendertrennung', () => {
    expect(formatNumber(Math.SQRT1_2)).toBe('0.7071067812')
    expect(formatNumber(1000000)).toBe("1'000'000")
    expect(formatNumber(-1234567.891)).toBe("−1'234'567.891")
    expect(formatNumber(0.1 + 0.2)).toBe('0.3')
    expect(formatNumber(1e20)).toBe('1 × 10²⁰')
    expect(formatNumber(1.5e-12)).toBe('1.5 × 10⁻¹²')
  })
})

describe('Rechner', () => {
  it('sqrt(2)*sin(30°) = 0.7071067812', () => {
    expect(show('sqrt(2)*sin(30°)')).toBe('0.7071067812')
    expect(show('sqrt(2)*sin(30)')).toBe('0.7071067812')
    expect(show('√2×sin(30)')).toBe('0.7071067812')
  })

  it('Winkel: Grad als Standard, Bogenmass umschaltbar', () => {
    expect(show('sin(90)')).toBe('1')
    expect(show('sin(pi/2)', rad)).toBe('1')
    expect(show('sin(30°)', rad)).toBe('0.5')
    expect(show('asin(0.5)')).toBe('30')
    expect(show('acos(0)', rad)).toBe('1.570796327')
  })

  it('keine Rundungsreste bei Trigonometrie', () => {
    expect(show('sin(180)')).toBe('0')
    expect(show('cos(90)')).toBe('0')
    expect(show('sin(pi)', rad)).toBe('0')
    expect(show('tan(90)')).toBe('ERR:undefined')
  })

  it('Potenzen, Wurzeln, Logarithmen, Fakultät, Konstanten', () => {
    expect(show('2^10')).toBe("1'024")
    expect(show('3²')).toBe('9')
    expect(show('∛27')).toBe('3')
    expect(show('ln(e)')).toBe('1')
    expect(show('log(1000)')).toBe('3')
    expect(show('log(8, 2)')).toBe('3')
    expect(show('5!')).toBe('120')
    expect(show('2π')).toBe('6.283185307')
    expect(show('(1+2)*3')).toBe('9')
  })

  it('Prozent', () => {
    expect(show('5%')).toBe('0.05')
    expect(show('200+10%')).toBe('220')
    expect(show('50*20%')).toBe('10')
  })

  it('Brüche und komplexe Zahlen', () => {
    expect(show('1/3')).toBe('0.3333333333')
    expect(show('sqrt(-4)')).toBe('2i')
    expect(show('(1+2i)*(1-2i)')).toBe('5')
  })

  it('Ans', () => {
    expect(show('Ans*2', { angle: 'deg', ans: 21 })).toBe('42')
  })

  it('Fehler', () => {
    expect(show('2+')).toBe('ERR:syntax')
    expect(show('foo(2)')).toBe('ERR:unknown')
    expect(show('')).toBe('ERR:empty')
    expect(show('1/0')).toBe('ERR:divzero')
  })

  it('Vorverarbeitung', () => {
    expect(preprocess('3×4÷2−1')).toBe('3*4/2-1')
    expect(preprocess('√2')).toBe('sqrt(2)')
  })
})

describe('Exakte Anzeige', () => {
  it('sqrt(2)*sin(30°) exakt √2/2', async () => {
    expect(await exact('sqrt(2)*sin(30°)')).toBe('√2/2')
    expect(await exact('sqrt(2)*sin(30)')).toBe('√2/2')
  })

  it('typische Formen', async () => {
    expect(await exact('1/3+1/6')).toBe('1/2')
    expect(await exact('0.1+0.2')).toBe('3/10')
    expect(await exact('sqrt(8)')).toBe('2√2')
    expect(await exact('cos(30)')).toBe('√3/2')
    expect(await exact('sqrt(12)/3')).toBe('2√3/3')
    expect(await exact('pi/2+pi')).toBe('3π/2')
    expect(await exact('asin(1/2)', rad)).toBe('π/6')
    expect(await exact('tan(60)')).toBe('√3')
    expect(await exact('(1+sqrt(5))/2')).toBe('(√5 + 1)/2')
    expect(await exact('2*(1+sqrt(2))')).toBe('2(√2 + 1)')
    expect(await exact('-sqrt(2)/2')).toBe('−√2/2')
    expect(await exact('2^10')).toBe("1'024")
    expect(await exact('e^2')).toBe('e²')
  })

  it('keine exakte Form, wenn es keine schöne gibt', async () => {
    expect(await exact('sin(1)', rad)).toBeNull()
    expect(await exact('ln(2)')).toBeNull()
  })

  it('Dezimal → Bruch', () => {
    expect(decimalToFraction('0.125')).toBe('(125/1000)')
    expect(decimalToFraction('1e-5')).toBe('(1/100000)')
    expect(decimalToFraction('42')).toBe('42')
  })
})

describe('Exakte Anzeige: Gegenprobe', () => {
  const cases = [
    'sqrt(2)*sin(30)', '1/3+1/6', 'sqrt(8)', 'sqrt(50)+sqrt(18)', 'cos(30)', 'sin(45)', 'tan(30)', 'sqrt(12)/3',
    'pi/2+pi', '(1+sqrt(5))/2', '2*(1+sqrt(2))', '(2-sqrt(3))/4', '-sqrt(2)/2', '3/(2*pi)', 'e^2/3', '2^(1/3)',
    '0.125+0.5', '1/sqrt(3)', '(3/4)^2', 'sqrt(2)*(3/2)', '10!/7!', '1/(1+sqrt(2))', 'pi^2/6', '5*sqrt(3)-2',
  ]
  for (const c of cases) {
    it(`${c} → exakte Anzeige hat denselben Wert`, async () => {
      const r = calculate(c, deg)
      expect(r.ok).toBe(true)
      if (!r.ok) return
      const e = await exactForm(c, { ...deg, numeric: r.numeric })
      if (!e) return
      const back = calculate(e.display, rad)
      expect(back.ok, `${e.display} nicht lesbar`).toBe(true)
      if (back.ok) expect(back.numeric).toBeCloseTo(r.numeric!, 9)
    })
  }
})

describe('Rechner: genauer (Runde 6)', () => {
  const calc = (s: string, angle: 'deg' | 'rad' = 'deg') => calculate(s, { angle })
  it('Division durch 0 und Überlauf statt ∞', () => {
    expect(calc('1÷0')).toMatchObject({ ok: false, error: 'divzero' })
    expect(calc('1/(2-2)')).toMatchObject({ ok: false, error: 'divzero' })
    expect(calc('0^-1')).toMatchObject({ ok: false, error: 'divzero' })
    expect(calc('10^400')).toMatchObject({ ok: false, error: 'overflow' })
    expect(calc('log(0)')).toMatchObject({ ok: false, error: 'undefined' })
    expect(calc('1/4')).toMatchObject({ ok: true, display: '0.25' })
    expect(calc('0/5')).toMatchObject({ ok: true, display: '0' })
  })
  it('sec, csc, cot an Polen', () => {
    expect(calc('csc(180)')).toMatchObject({ ok: false, error: 'undefined' })
    expect(calc('sec(90)')).toMatchObject({ ok: false, error: 'undefined' })
    expect(calc('cot(90)')).toMatchObject({ ok: true, display: '0' })
    expect(calc('sec(60)')).toMatchObject({ ok: true, display: '2' })
  })
})

describe('Rechner: gesperrte Funktionen (Werkbank-Links)', () => {
  it('riesige Matrizen und Umbau von math.js sind gesperrt', () => {
    const t0 = performance.now()
    for (const s of ['zeros(30000,30000)', 'createUnit("foo")', 'import({a:1})', 'config({number:"BigNumber"})', '1:100000000', 'evaluate("1+1")', 'f(x)=x^2'])
      expect(calculate(s, { angle: 'deg' }).ok, s).toBe(false)
    expect(performance.now() - t0).toBeLessThan(500)
    expect(calculate('2+3', { angle: 'deg' })).toMatchObject({ ok: true, display: '5' })
  })
})
