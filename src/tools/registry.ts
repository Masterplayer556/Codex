// Zentrales Verzeichnis aller Tools: Navigation, Seitenmenü und Suche lesen von hier.
import type { MessageKey } from '../i18n/de'

export type AreaId = 'decoder' | 'convert' | 'calc' | 'workbench'

export interface Area {
  id: AreaId
  path: string
  label: MessageKey
}

export interface ToolDef {
  id: string
  area: AreaId
  path: string
  name: MessageKey
  /** Suchbegriffe (klein, ohne Akzente), DE und EN */
  keywords: string[]
  /** Etappe, in der das Tool kommt (bis dahin Platzhalter) */
  stage: number
}

export const AREAS: Area[] = [
  { id: 'decoder', path: '/decoder', label: 'nav.decoder' },
  { id: 'convert', path: '/convert', label: 'nav.convert' },
  { id: 'calc', path: '/calc', label: 'nav.calc' },
  { id: 'workbench', path: '/workbench', label: 'nav.workbench' },
]

const tool = (id: string, area: AreaId, name: MessageKey, stage: number, keywords: string[]): ToolDef => ({
  id,
  area,
  path: area === 'workbench' ? '/workbench' : `/${area}/${id}`,
  name,
  stage,
  keywords: [id, ...keywords],
})

export const TOOLS: ToolDef[] = [
  tool('caesar', 'decoder', 'tool.caesar', 2, ['caesar', 'cäsar', 'rot13', 'rot', 'verschiebung', 'shift']),
  tool('vigenere', 'decoder', 'tool.vigenere', 2, ['vigenere', 'vigenère', 'vigenaire', 'schluesselwort', 'keyword', 'autokey', 'beaufort']),
  tool('pigpen', 'decoder', 'tool.pigpen', 2, ['pigpen', 'freimaurer', 'freemason', 'schweinestall']),
  tool('a1z26', 'decoder', 'tool.a1z26', 7, ['a1z26', 'a=1', 'buchstabennummern', 'letter numbers', 'alphabetposition']),
  tool('atbash', 'decoder', 'tool.atbash', 9, ['atbash', 'spiegel', 'mirror', 'umgekehrtes alphabet', 'reverse alphabet']),
  tool('railfence', 'decoder', 'tool.railfence', 9, ['railfence', 'rail fence', 'gartenzaun', 'zickzack', 'zigzag', 'transposition']),
  tool('playfair', 'decoder', 'tool.playfair', 9, ['playfair', 'quadrat', 'square', 'digraph', 'wheatstone']),
  tool('morse', 'convert', 'tool.morse', 3, ['morse', 'morsecode', 'morsen']),
  tool('numbers', 'convert', 'tool.numbers', 3, ['zahlensysteme', 'zahlensystem', 'number', 'hex', 'hexadezimal', 'hexadecimal', 'binaer', 'binär', 'binary', 'oktal', 'octal', 'dezimal', 'decimal']),
  tool('ascii', 'convert', 'tool.ascii', 6, ['ascii', 'unicode', 'zeichencode', 'charcode', 'utf8', 'utf-8']),
  tool('base64', 'convert', 'tool.base64', 6, ['base64', 'b64']),
  tool('url', 'convert', 'tool.url', 6, ['url', 'urlencode', 'percent', 'prozent-encoding']),
  tool('roman', 'convert', 'tool.roman', 6, ['roemisch', 'römisch', 'roman', 'roemische zahlen', 'römische zahlen']),
  tool('units', 'convert', 'tool.units', 6, ['einheiten', 'units', 'laenge', 'länge', 'gewicht', 'temperatur', 'flaeche', 'fläche', 'volumen', 'geschwindigkeit', 'length', 'weight', 'temperature', 'area', 'volume', 'speed']),
  tool('scientific', 'calc', 'tool.scientific', 3, ['rechner', 'taschenrechner', 'calculator', 'wissenschaftlich', 'scientific', 'sinus', 'wurzel', 'sqrt']),
  tool('programmer', 'calc', 'tool.programmer', 7, ['programmierer', 'programmer', 'bitweise', 'bitwise', 'xor']),
  tool('graph', 'calc', 'tool.graph', 7, ['graph', 'funktion', 'plot', 'plotter', 'function']),
  tool('advanced', 'calc', 'tool.advanced', 7, ['erweitert', 'advanced', 'gleichung', 'equation', 'ableitung', 'integral', 'matrix', 'statistik', 'statistics', 'primfaktor', 'ggt', 'kgv']),
  tool('workbench', 'workbench', 'tool.workbench', 6, ['werkbank', 'workbench', 'kette', 'chain', 'rezept', 'recipe', 'cyberchef']),
]

export function findTool(area: string, id: string): ToolDef | undefined {
  return TOOLS.find((t) => t.area === area && t.id === id)
}
