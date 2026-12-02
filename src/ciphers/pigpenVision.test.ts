import { describe, expect, it } from 'vitest'
import { pigpenDecode, pigpenEncode, type PigpenToken, type PigpenVariant } from './pigpen'
import { glyphGeometry } from './pigpenGeometry'
import { applyH, autoStraighten, estimateSkew, homography, rotateGray, warpQuad, type Pt } from './pigpenDeskew'
import { recognizePigpen, type GrayImage } from './pigpenVision'

/** Kleiner Zufallsgenerator mit Startwert (gleiche Bilder bei jedem Lauf) */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

interface DrawOptions {
  cell?: number
  stroke?: number
  jitter?: number
  invert?: boolean
  perLine?: number
  seed?: number
}

/** Zeichnet Tokens wie auf Papier: Symbole in Zellen, Wortabstand, optional Zeilenumbruch und Zittern */
function render(tokens: PigpenToken[], o: DrawOptions = {}): GrayImage {
  const cell = o.cell ?? 60
  const stroke = o.stroke ?? 4
  const rand = rng(o.seed ?? 1)
  const j = () => (rand() - 0.5) * 2 * (o.jitter ?? 0)
  const perLine = o.perLine ?? 99
  const items: { code: string; x: number; y: number }[] = []
  let x = cell * 0.5
  let line = 0
  let col = 0
  for (const t of tokens) {
    if (t.kind === 'char') {
      x += cell * 0.9
      continue
    }
    if (col >= perLine) {
      line++
      col = 0
      x = cell * 0.5
    }
    items.push({ code: t.code, x, y: cell * 0.5 + line * cell * 1.6 })
    x += cell
    col++
  }
  const w = Math.ceil(x + cell)
  const h = Math.ceil(cell * 1.6 * (line + 1) + cell * 0.5)
  const data = new Uint8Array(w * h).fill(o.invert ? 20 : 235)
  const ink = o.invert ? 240 : 25
  const disc = (cx: number, cy: number, r: number) => {
    for (let yy = Math.floor(cy - r); yy <= cy + r; yy++)
      for (let xx = Math.floor(cx - r); xx <= cx + r; xx++)
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r) data[yy * w + xx] = ink
  }
  for (const it of items) {
    const g = glyphGeometry(it.code)!
    const s = (cell * 0.8) / 24
    const P = (p: [number, number]): [number, number] => [it.x + p[0] * s + j(), it.y + p[1] * s + j()]
    for (const l of g.lines) {
      const pts = l.map(P)
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]]
        const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))
        for (let k = 0; k <= steps; k++) disc(a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps, stroke / 2)
      }
    }
    if (g.dot) {
      const [dx, dy] = P(g.dot)
      disc(dx, dy, stroke * 1.1)
    }
  }
  return { width: w, height: h, data }
}

const read = (img: GrayImage, v: PigpenVariant = 'classic') => pigpenDecode(recognizePigpen(img).tokens, v)

describe('Pigpen-Fotoerkennung', () => {
  it('alle 26 Symbole einzeln', () => {
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    expect(read(render(pigpenEncode(abc, 'classic', 'without'), { perLine: 9 }))).toBe('ABCDEFGHI JKLMNOPQR STUVWXYZ')
  })

  it('Wörter mit Abstand', () => {
    expect(read(render(pigpenEncode('HALLO WELT', 'classic', 'without')))).toBe('HALLO WELT')
  })

  it('Variante «Alternativ»', () => {
    expect(read(render(pigpenEncode('GEHEIMNIS', 'alternate', 'without')), 'alternate')).toBe('GEHEIMNIS')
  })

  it('zittrige Linien', () => {
    for (const seed of [2, 3, 4, 5, 6, 7]) expect(read(render(pigpenEncode('TREFFPUNKT BAHNHOF', 'classic', 'without'), { jitter: 2.5, seed }))).toBe('TREFFPUNKT BAHNHOF')
  })

  it('dicke Striche', () => {
    expect(read(render(pigpenEncode('TREFFPUNKT BAHNHOF', 'classic', 'without'), { stroke: 6 }))).toBe('TREFFPUNKT BAHNHOF')
  })

  it('handgezeichnet: zittrige Linien, dickere Striche', () => {
    for (const seed of [2, 3, 4, 5, 6, 7, 8, 9]) {
      expect(read(render(pigpenEncode('TREFFPUNKT BAHNHOF', 'classic', 'without'), { jitter: 2.5, stroke: 6, seed }))).toBe('TREFFPUNKT BAHNHOF')
    }
  })

  it('kleine Symbole und helle Schrift auf dunklem Grund', () => {
    expect(read(render(pigpenEncode('CODEX', 'classic', 'without'), { cell: 28, stroke: 2 }))).toBe('CODEX')
    expect(read(render(pigpenEncode('CODEX', 'classic', 'without'), { invert: true }))).toBe('CODEX')
  })

  it('leeres Bild', () => {
    expect(recognizePigpen({ width: 10, height: 10, data: new Uint8Array(100).fill(255) }).tokens).toEqual([])
  })
})

describe('Pigpen-Foto entzerren', () => {
  it('schräges Foto wird geradegezogen', () => {
    const flat = render(pigpenEncode('TREFFPUNKT BAHNHOF', 'classic', 'without'), { jitter: 1.5, perLine: 9 })
    expect(read(flat)).toBe('TREFFPUNK T BAHNHOF')
    for (const deg of [-14, 9, 22]) {
      const tilted = rotateGray(flat, deg)
      const est = estimateSkew(tilted)
      expect(Math.abs(est - deg)).toBeLessThan(1.5)
      // Zeilenumbruch nach 9 Symbolen zählt als Leerzeichen, wie beim geraden Bild
      expect(read(autoStraighten(tilted).img)).toBe(read(flat))
    }
  })

  it('Perspektive über vier Ecken', () => {
    const flat = render(pigpenEncode('CODEX GEHEIM', 'classic', 'without'))
    const W = flat.width
    const H = flat.height
    // Blatt schräg von oben fotografiert: oben schmaler als unten
    const quad: Pt[] = [
      [W * 0.25, H * 0.3],
      [W * 1.05, H * 0.2],
      [W * 1.25, H * 1.4],
      [W * 0.05, H * 1.5],
    ]
    const canvasW = Math.ceil(W * 1.4)
    const canvasH = Math.ceil(H * 1.8)
    // Foto erzeugen: Leinwandpunkt → Blattpunkt
    const h = homography(quad, [
      [0, 0],
      [W - 1, 0],
      [W - 1, H - 1],
      [0, H - 1],
    ])
    const photo = { width: canvasW, height: canvasH, data: new Uint8Array(canvasW * canvasH).fill(235) }
    for (let y = 0; y < canvasH; y++)
      for (let x = 0; x < canvasW; x++) {
        const [u, v] = applyH(h, [x, y])
        if (u >= 0 && v >= 0 && u < W - 1 && v < H - 1) photo.data[y * canvasW + x] = flat.data[Math.round(v) * W + Math.round(u)]
      }
    expect(read(warpQuad(photo, quad))).toBe('CODEX GEHEIM')
  })
})
