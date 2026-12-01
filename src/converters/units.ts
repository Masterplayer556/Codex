// Einheiten: Länge, Gewicht, Temperatur, Fläche, Volumen, Geschwindigkeit, Daten, Zeit.
export type Category = 'length' | 'mass' | 'temperature' | 'area' | 'volume' | 'speed' | 'data' | 'time'

export interface Unit {
  id: string
  /** Faktor zur Basiseinheit (bei Temperatur nicht verwendet) */
  factor: number
}

const u = (id: string, factor: number): Unit => ({ id, factor })

export const UNITS: Record<Category, Unit[]> = {
  // Basis: Meter
  length: [u('mm', 1e-3), u('cm', 1e-2), u('dm', 0.1), u('m', 1), u('km', 1e3), u('in', 0.0254), u('ft', 0.3048), u('yd', 0.9144), u('mi', 1609.344), u('nmi', 1852)],
  // Basis: Kilogramm
  mass: [u('mg', 1e-6), u('g', 1e-3), u('kg', 1), u('t', 1e3), u('oz', 0.028349523125), u('lb', 0.45359237), u('st', 6.35029318)],
  temperature: [u('°C', 1), u('°F', 1), u('K', 1)],
  // Basis: Quadratmeter
  area: [u('mm²', 1e-6), u('cm²', 1e-4), u('m²', 1), u('a', 100), u('ha', 1e4), u('km²', 1e6), u('in²', 0.00064516), u('ft²', 0.09290304), u('ac', 4046.8564224)],
  // Basis: Liter
  volume: [u('ml', 1e-3), u('cl', 1e-2), u('dl', 0.1), u('l', 1), u('m³', 1000), u('cm³', 1e-3), u('tsp', 0.00492892159375), u('tbsp', 0.01478676478125), u('fl oz', 0.0295735295625), u('cup', 0.2365882365), u('gal', 3.785411784)],
  // Basis: Meter pro Sekunde
  speed: [u('m/s', 1), u('km/h', 1 / 3.6), u('mph', 0.44704), u('kn', 1852 / 3600), u('ft/s', 0.3048)],
  // Basis: Byte
  data: [
    u('bit', 1 / 8), u('B', 1),
    u('kB', 1e3), u('MB', 1e6), u('GB', 1e9), u('TB', 1e12),
    u('KiB', 1024), u('MiB', 1024 ** 2), u('GiB', 1024 ** 3), u('TiB', 1024 ** 4),
    u('kbit', 125), u('Mbit', 125e3), u('Gbit', 125e6),
  ],
  // Basis: Sekunde (Jahr = 365.25 Tage)
  time: [u('ms', 1e-3), u('s', 1), u('min', 60), u('h', 3600), u('d', 86400), u('wk', 604800), u('mo', 2629800), u('yr', 31557600)],
}

export const CATEGORIES = Object.keys(UNITS) as Category[]

function toKelvin(v: number, unit: string): number {
  if (unit === '°C') return v + 273.15
  if (unit === '°F') return (v - 32) * (5 / 9) + 273.15
  return v
}

function fromKelvin(k: number, unit: string): number {
  if (unit === '°C') return k - 273.15
  if (unit === '°F') return (k - 273.15) * (9 / 5) + 32
  return k
}

export function findCategory(unitId: string): Category | null {
  return CATEGORIES.find((c) => UNITS[c].some((x) => x.id === unitId)) ?? null
}

/** Rechnet einen Wert um. Wirft bei unbekannter Einheit oder verschiedenen Kategorien. */
export function convertUnit(value: number, from: string, to: string): number {
  const c = findCategory(from)
  if (!c || c !== findCategory(to)) throw new Error('units')
  if (c === 'temperature') return fromKelvin(toKelvin(value, from), to)
  const f = UNITS[c].find((x) => x.id === from)!.factor
  const t = UNITS[c].find((x) => x.id === to)!.factor
  return (value * f) / t
}
