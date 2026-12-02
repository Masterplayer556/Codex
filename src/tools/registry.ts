// Zentrales Verzeichnis aller Tools: Navigation, Seitenmenü und Suche lesen von hier.
import {
  AudioWaveform,
  Binary,
  Box,
  Braces,
  Brackets,
  Calculator,
  CalendarClock,
  CaseSensitive,
  ChartColumn,
  ChartSpline,
  Code,
  Cog,
  Columns3,
  Disc3,
  Fence,
  Fingerprint,
  Flag,
  FlipHorizontal2,
  Grid2x2,
  Grid3x3,
  GripVertical,
  Hash,
  Image,
  KeyRound,
  Landmark,
  Layers,
  LayoutGrid,
  Link,
  ListOrdered,
  MapPin,
  Megaphone,
  Palette,
  QrCode,
  Radio,
  RadioTower,
  RefreshCw,
  Replace,
  Ruler,
  Sigma,
  Smartphone,
  Split,
  SquareFunction,
  SquarePlus,
  Terminal,
  WholeWord,
  type LucideIcon,
} from 'lucide-react'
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
  /** Symbol in Listen und im «Mehr»-Tab */
  icon: LucideIcon
}

/** Symbol je Tool (z. B. Caesar = Chiffrierscheibe) */
const ICONS: Record<string, LucideIcon> = {
  caesar: Disc3,
  vigenere: KeyRound,
  pigpen: Hash,
  a1z26: ListOrdered,
  atbash: FlipHorizontal2,
  railfence: Fence,
  playfair: Grid2x2,
  enigma: Cog,
  affine: SquareFunction,
  bacon: CaseSensitive,
  polybius: Grid3x3,
  columnar: Columns3,
  rot47: RefreshCw,
  bifid: Split,
  trifid: Box,
  adfgvx: RadioTower,
  foursquare: LayoutGrid,
  nihilist: SquarePlus,
  substitution: Replace,
  morse: Radio,
  numbers: Binary,
  ascii: Code,
  base64: Braces,
  url: Link,
  roman: Landmark,
  units: Ruler,
  braille: GripVertical,
  nato: Megaphone,
  hash: Fingerprint,
  base32: Brackets,
  timestamp: CalendarClock,
  spectrogram: AudioWaveform,
  numberwords: WholeWord,
  color: Palette,
  textstats: ChartColumn,
  t9: Smartphone,
  semaphore: Flag,
  stego: Image,
  qr: QrCode,
  coords: MapPin,
  scientific: Calculator,
  programmer: Terminal,
  graph: ChartSpline,
  advanced: Sigma,
  workbench: Layers,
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
  icon: ICONS[id],
})

export const TOOLS: ToolDef[] = [
  tool('caesar', 'decoder', 'tool.caesar', 2, ['caesar', 'cäsar', 'rot13', 'rot', 'verschiebung', 'shift']),
  tool('vigenere', 'decoder', 'tool.vigenere', 2, ['vigenere', 'vigenère', 'vigenaire', 'schluesselwort', 'keyword', 'autokey', 'beaufort']),
  tool('pigpen', 'decoder', 'tool.pigpen', 2, ['pigpen', 'freimaurer', 'freemason', 'schweinestall']),
  tool('a1z26', 'decoder', 'tool.a1z26', 7, ['a1z26', 'a=1', 'buchstabennummern', 'letter numbers', 'alphabetposition']),
  tool('atbash', 'decoder', 'tool.atbash', 9, ['atbash', 'spiegel', 'mirror', 'umgekehrtes alphabet', 'reverse alphabet']),
  tool('railfence', 'decoder', 'tool.railfence', 9, ['railfence', 'rail fence', 'gartenzaun', 'zickzack', 'zigzag', 'transposition']),
  tool('playfair', 'decoder', 'tool.playfair', 9, ['playfair', 'quadrat', 'square', 'digraph', 'wheatstone']),
  tool('enigma', 'decoder', 'tool.enigma', 10, ['enigma', 'walzen', 'rotor', 'chiffriermaschine', 'cipher machine', 'wehrmacht']),
  tool('affine', 'decoder', 'tool.affine', 10, ['affin', 'affine', 'ax+b', 'multiplikativ']),
  tool('bacon', 'decoder', 'tool.bacon', 10, ['bacon', 'baconian', 'aabab', 'francis bacon']),
  tool('polybius', 'decoder', 'tool.polybius', 10, ['polybios', 'polybius', 'klopfcode', 'tap code', 'klopfzeichen', 'quadrat']),
  tool('columnar', 'decoder', 'tool.columnar', 10, ['spaltentransposition', 'spalten', 'columnar', 'transposition', 'doppelwuerfel', 'doppelwürfel']),
  tool('rot47', 'decoder', 'tool.rot47', 11, ['rot47', 'rot18', 'rot5', 'ascii rotation', 'drehen']),
  tool('bifid', 'decoder', 'tool.bifid', 11, ['bifid', 'delastelle', 'polybios', 'quadrat', 'fraktioniert', 'fractionated']),
  tool('trifid', 'decoder', 'tool.trifid', 11, ['trifid', 'delastelle', 'wuerfel', 'würfel', 'cube', 'fraktioniert']),
  tool('adfgvx', 'decoder', 'tool.adfgvx', 11, ['adfgvx', 'adfgx', 'erster weltkrieg', 'world war', 'nebel', 'funk']),
  tool('foursquare', 'decoder', 'tool.foursquare', 11, ['vierquadrat', 'four square', 'foursquare', 'vier quadrate', 'delastelle']),
  tool('nihilist', 'decoder', 'tool.nihilist', 11, ['nihilist', 'nihilisten', 'polybios', 'russland', 'zahlen addieren']),
  tool('substitution', 'decoder', 'tool.substitution', 12, ['substitution', 'monoalphabetisch', 'monoalphabetic', 'geheimalphabet', 'cryptogram', 'kryptogramm', 'buchstaben ersetzen']),
  tool('morse', 'convert', 'tool.morse', 3, ['morse', 'morsecode', 'morsen']),
  tool('numbers', 'convert', 'tool.numbers', 3, ['zahlensysteme', 'zahlensystem', 'number', 'hex', 'hexadezimal', 'hexadecimal', 'binaer', 'binär', 'binary', 'oktal', 'octal', 'dezimal', 'decimal']),
  tool('ascii', 'convert', 'tool.ascii', 6, ['ascii', 'unicode', 'zeichencode', 'charcode', 'utf8', 'utf-8']),
  tool('base64', 'convert', 'tool.base64', 6, ['base64', 'b64']),
  tool('url', 'convert', 'tool.url', 6, ['url', 'urlencode', 'percent', 'prozent-encoding']),
  tool('roman', 'convert', 'tool.roman', 6, ['roemisch', 'römisch', 'roman', 'roemische zahlen', 'römische zahlen']),
  tool('units', 'convert', 'tool.units', 6, ['einheiten', 'units', 'laenge', 'länge', 'gewicht', 'temperatur', 'flaeche', 'fläche', 'volumen', 'geschwindigkeit', 'length', 'weight', 'temperature', 'area', 'volume', 'speed']),
  tool('braille', 'convert', 'tool.braille', 10, ['braille', 'blindenschrift', 'punktschrift']),
  tool('nato', 'convert', 'tool.nato', 10, ['nato', 'buchstabiertafel', 'buchstabieren', 'alfa bravo', 'spelling', 'din 5009', 'funkalphabet']),
  tool('hash', 'convert', 'tool.hash', 10, ['hash', 'md5', 'sha', 'sha256', 'sha1', 'crc32', 'pruefsumme', 'prüfsumme', 'checksum']),
  tool('base32', 'convert', 'tool.base32', 10, ['base32', 'b32']),
  tool('timestamp', 'convert', 'tool.timestamp', 10, ['zeitstempel', 'timestamp', 'unix', 'epoch', 'datum', 'date', 'uhrzeit']),
  tool('spectrogram', 'convert', 'tool.spectrogram', 10, ['spektrogramm', 'spectrogram', 'audio', 'versteckt', 'hidden', 'steganographie', 'stego', 'ton', 'wav']),
  tool('numberwords', 'convert', 'tool.numberwords', 11, ['zahlwoerter', 'zahlwörter', 'number words', 'ausschreiben', 'spell out', 'zahlen in worten']),
  tool('color', 'convert', 'tool.color', 11, ['farbe', 'farben', 'color', 'colour', 'hex', 'rgb', 'hsl', 'hsv', 'cmyk', 'farbcode']),
  tool('textstats', 'convert', 'tool.textstats', 11, ['statistik', 'text statistik', 'zaehlen', 'zählen', 'woerter', 'wörter', 'word count', 'koinzidenz', 'entropie']),
  tool('t9', 'convert', 'tool.t9', 11, ['t9', 'handy', 'sms', 'multitap', 'multi-tap', 'tastatur', 'keypad', 'phone']),
  tool('semaphore', 'convert', 'tool.semaphore', 11, ['semaphor', 'semaphore', 'winkeralphabet', 'flaggen', 'flags', 'winker']),
  tool('stego', 'convert', 'tool.stego', 11, ['steganographie', 'steganografie', 'stego', 'lsb', 'bild', 'image', 'versteckt', 'hidden', 'bitebene']),
  tool('qr', 'convert', 'tool.qr', 11, ['qr', 'qr-code', 'qrcode', 'barcode', 'scannen', 'scan']),
  tool('coords', 'convert', 'tool.coords', 12, ['koordinaten', 'coordinates', 'gps', 'geocaching', 'lv95', 'lv03', 'swisstopo', 'utm', 'grad minuten', 'peilung', 'projektion', 'wegpunkt']),
  tool('scientific', 'calc', 'tool.scientific', 3, ['rechner', 'taschenrechner', 'calculator', 'wissenschaftlich', 'scientific', 'sinus', 'wurzel', 'sqrt']),
  tool('programmer', 'calc', 'tool.programmer', 7, ['programmierer', 'programmer', 'bitweise', 'bitwise', 'xor']),
  tool('graph', 'calc', 'tool.graph', 7, ['graph', 'funktion', 'plot', 'plotter', 'function']),
  tool('advanced', 'calc', 'tool.advanced', 7, ['erweitert', 'advanced', 'gleichung', 'equation', 'ableitung', 'integral', 'matrix', 'statistik', 'statistics', 'primfaktor', 'ggt', 'kgv']),
  tool('workbench', 'workbench', 'tool.workbench', 6, ['werkbank', 'workbench', 'kette', 'chain', 'rezept', 'recipe', 'cyberchef']),
]

export function findTool(area: string, id: string): ToolDef | undefined {
  return TOOLS.find((t) => t.area === area && t.id === id)
}
