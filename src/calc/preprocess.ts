// Wandelt Tastenfeld- und Unicode-Schreibweise in math.js-Syntax um.

const SUP_DIGITS: Record<string, string> = {
  '⁻': '-', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
}

const REPLACE: [RegExp, string | ((m: string) => string)][] = [
  [/[×·∙]/g, '*'],
  [/'/g, ''],
  [/÷/g, '/'],
  [/[−–]/g, '-'],
  [/π/g, ' pi '],
  [/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)'],
  [/√/g, 'sqrt'],
  [/∛\s*(\d+(?:\.\d+)?)/g, 'cbrt($1)'],
  [/∛/g, 'cbrt'],
  [/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m: string) => '^(' + [...m].map((c) => SUP_DIGITS[c] ?? c).join('') + ')'],
  [/°/g, ' deg '],
  [/\bAns\b/gi, 'Ans'],
]

export function preprocess(input: string): string {
  let s = input.normalize('NFC')
  for (const [re, to] of REPLACE) s = s.replace(re, to as string)
  return s.trim()
}
