import type { MessageKey } from '../../i18n/de'

export type KeyKind = 'num' | 'fn' | 'op' | 'eq'

export interface KeyFace {
  label: string
  /** Einzufügender Text; fehlt bei Aktionen */
  insert?: string
  action?: 'second' | 'clear' | 'equals' | 'backspace'
  aria?: MessageKey
}

export interface KeyDef extends KeyFace {
  kind: KeyKind
  second?: KeyFace
}

const fn = (label: string, insert: string, aria?: MessageKey, second?: KeyFace): KeyDef => ({ kind: 'fn', label, insert, aria, second })
const num = (d: string, aria?: MessageKey): KeyDef => ({ kind: 'num', label: d, insert: d, aria })
const op = (label: string, insert: string, aria: MessageKey): KeyDef => ({ kind: 'op', label, insert, aria })

/** Tastenfeld «Wissenschaftlich», 4 Spalten */
export const SCIENTIFIC_KEYS: KeyDef[][] = [
  [
    { kind: 'fn', label: '2nd', action: 'second', aria: 'calc.second' },
    fn('sin', 'sin(', undefined, { label: 'sin⁻¹', insert: 'asin(' }),
    fn('cos', 'cos(', undefined, { label: 'cos⁻¹', insert: 'acos(' }),
    fn('tan', 'tan(', undefined, { label: 'tan⁻¹', insert: 'atan(' }),
  ],
  [
    fn('x²', '²', 'key.square', { label: 'x³', insert: '³', aria: 'key.cube' }),
    fn('xʸ', '^', 'key.power'),
    fn('√', '√(', 'key.sqrt', { label: '∛', insert: '∛(', aria: 'key.cbrt' }),
    fn('log', 'log(', 'key.log', { label: '10ˣ', insert: '10^(', aria: 'key.pow10' }),
  ],
  [
    fn('ln', 'ln(', 'key.ln', { label: 'eˣ', insert: 'e^(', aria: 'key.exp' }),
    fn('x!', '!', 'key.fact', { label: '1/x', insert: '^(-1)', aria: 'key.inv' }),
    fn('π', 'π', 'key.pi'),
    fn('e', 'e', 'key.e'),
  ],
  [
    { kind: 'fn', label: 'AC', action: 'clear', aria: 'calc.clear' },
    fn('(', '(', 'key.open'),
    fn(')', ')', 'key.close'),
    op('÷', '÷', 'key.div'),
  ],
  [num('7'), num('8'), num('9'), op('×', '×', 'key.mul')],
  [num('4'), num('5'), num('6'), op('−', '−', 'key.sub')],
  [num('1'), num('2'), num('3'), op('+', '+', 'key.add')],
  [
    num('0'),
    num('.', 'key.point'),
    { kind: 'num', label: '%', insert: '%', aria: 'key.percent', second: { label: 'Ans', insert: 'Ans', aria: 'key.ans' } },
    { kind: 'eq', label: '=', action: 'equals', aria: 'calc.equals' },
  ],
]

/** Tasten, die nach «=» mit dem letzten Ergebnis weiterrechnen */
export const CONTINUES_WITH_ANS = new Set(['+', '−', '×', '÷', '^', '²', '³', '!', '%', '^(-1)'])

/** Löscht ein ganzes Funktionswort vor der Schreibmarke (sin( → weg) */
export function deleteBefore(text: string, caret: number): { text: string; caret: number } {
  const before = text.slice(0, caret)
  const m = /(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|sqrt\(|√\(|∛\(|10\^\(|e\^\(|\^\(-1\)|Ans)$/.exec(before)
  const n = m ? m[0].length : before.length ? [...before].slice(-1)[0].length : 0
  return { text: text.slice(0, caret - n) + text.slice(caret), caret: caret - n }
}

const pf = (label: string, insert: string, aria?: MessageKey): KeyDef => ({ kind: 'fn', label, insert, aria })

/** Tastenfeld «Programmierer», 4 Spalten */
export const PROGRAMMER_KEYS: KeyDef[][] = [
  [num('A'), num('B'), num('C'), num('D')],
  [num('E'), num('F'), pf('(', '(', 'key.open'), pf(')', ')', 'key.close')],
  [pf('AND', ' AND '), pf('OR', ' OR '), pf('XOR', ' XOR '), pf('NOT', 'NOT ')],
  [pf('<<', ' << '), pf('>>', ' >> '), pf('%', ' % ', 'key.mod'), op('÷', '÷', 'key.div')],
  [num('7'), num('8'), num('9'), op('×', '×', 'key.mul')],
  [num('4'), num('5'), num('6'), op('−', '−', 'key.sub')],
  [num('1'), num('2'), num('3'), op('+', '+', 'key.add')],
  [
    { kind: 'fn', label: 'AC', action: 'clear', aria: 'calc.clear' },
    num('0'),
    { kind: 'fn', label: '⌫', action: 'backspace', aria: 'calc.backspace' },
    { kind: 'eq', label: '=', action: 'equals', aria: 'calc.equals' },
  ],
]
