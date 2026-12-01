// Erkennt, ob eine Eingabe ein Tool-Name ist (z. B. «morse», «hex»).
import type { Translate } from '../i18n/i18n'
import { TOOLS, type ToolDef } from './registry'

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Liefert passende Tools, sortiert nach Güte.
 * Nur kurze Eingaben (max. 3 Wörter, 30 Zeichen) gelten als Tool-Suche,
 * damit eingefügte Geheimtexte nicht zufällig Tools treffen.
 */
export function searchTools(query: string, t?: Translate): ToolDef[] {
  const q = normalize(query)
  if (q.length < 2 || q.length > 30 || q.split(' ').length > 3) return []

  const scored: { tool: ToolDef; score: number }[] = []
  for (const tool of TOOLS) {
    const terms = tool.keywords.map(normalize)
    if (t) terms.push(normalize(t(tool.name)))
    let score = 0
    for (const term of terms) {
      if (term === q) score = Math.max(score, 3)
      else if (term.startsWith(q) && q.length >= 3) score = Math.max(score, 2)
      else if (q.length >= 4 && term.split(/[\s↔/-]+/).some((w) => w.startsWith(q))) score = Math.max(score, 1)
    }
    if (score > 0) scored.push({ tool, score })
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.tool)
}
