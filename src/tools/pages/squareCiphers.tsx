// Seiten-Bausteine für die Quadrat-Verfahren: Schlüssel-Buchstaben und Anzeigen.
import { SquareGrid } from '../../components/tool/SquareGrid'
import { ABC25, ABC25Q, ABC27, ABC36, keySquare, normChar, upper } from '../../ciphers/squares'

const keyLetters = (key: string, alphabet: string) => new Set([...upper(key)].map((c) => normChar(c, alphabet)).filter(Boolean))

export function Square5({ title, keyText, merge = 'ij' }: { title: string; keyText: string; merge?: 'ij' | 'q' }) {
  const abc = merge === 'q' ? ABC25Q : ABC25
  return <SquareGrid title={title} chars={keySquare(keyText, abc)} cols={5} rowLabels="12345" colLabels="12345" highlight={keyLetters(keyText, abc)} />
}

export function Cube3({ title, keyText }: { title: string; keyText: string }) {
  const cube = keySquare(keyText, ABC27)
  const hl = keyLetters(keyText, ABC27)
  return (
    <div className="sq-layers">
      {[0, 1, 2].map((l) => (
        <SquareGrid key={l} title={`${title} ${l + 1}`} chars={cube.slice(l * 9, l * 9 + 9)} cols={3} highlight={hl} />
      ))}
    </div>
  )
}

export function AdfgvxSquare({ title, keyText, variant }: { title: string; keyText: string; variant: 'adfgx' | 'adfgvx' }) {
  const abc = variant === 'adfgx' ? ABC25 : ABC36
  const lab = variant === 'adfgx' ? 'ADFGX' : 'ADFGVX'
  return <SquareGrid title={title} chars={keySquare(keyText, abc)} cols={lab.length} rowLabels={lab} colLabels={lab} highlight={keyLetters(keyText, abc)} />
}

export function FourSquares({ labels, key1, key2, merge }: { labels: [string, string]; key1: string; key2: string; merge: 'ij' | 'q' }) {
  const abc = merge === 'q' ? ABC25Q : ABC25
  return (
    <div className="sq-quad">
      <SquareGrid title={labels[0]} chars={abc} cols={5} small />
      <SquareGrid title={`${labels[1]} 1`} chars={keySquare(key1, abc)} cols={5} highlight={keyLetters(key1, abc)} small />
      <SquareGrid title={`${labels[1]} 2`} chars={keySquare(key2, abc)} cols={5} highlight={keyLetters(key2, abc)} small />
      <SquareGrid title={labels[0]} chars={abc} cols={5} small />
    </div>
  )
}
