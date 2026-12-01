import type { PigpenToken } from '../../ciphers/pigpen'
import { PigpenGlyph } from './PigpenGlyph'

/** Zeigt eine Folge von Pigpen-Symbolen (und übrigen Zeichen) mit Zeilenumbruch an Wortgrenzen. */
export function PigpenText({ tokens, size = 28 }: { tokens: PigpenToken[]; size?: number }) {
  const words: PigpenToken[][] = [[]]
  for (const tk of tokens) {
    if (tk.kind === 'char' && /\s/.test(tk.ch)) words.push([])
    else words[words.length - 1].push(tk)
  }
  return (
    <span className="pigpen-text">
      {words.map((w, i) =>
        w.length ? (
          <span key={i} className="pigpen-word">
            {w.map((tk, j) =>
              tk.kind === 'symbol' ? (
                <PigpenGlyph key={j} code={tk.code} size={size} />
              ) : (
                <span key={j} className="pigpen-char">
                  {tk.ch}
                </span>
              ),
            )}
          </span>
        ) : null,
      )}
    </span>
  )
}
