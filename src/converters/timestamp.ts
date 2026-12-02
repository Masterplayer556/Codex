// Unix-Zeitstempel ↔ Datum. Sekunden oder Millisekunden werden an der Grösse erkannt.

export interface TimeInfo {
  ms: number
  seconds: number
  iso: string
  /** Erkannt als Millisekunden? */
  wasMs: boolean
}

/** Zahl (Sekunden oder Millisekunden) oder Datumstext (ISO, «2026-12-02 08:30», «02.12.2026 08:30») → Zeitpunkt; ungültig → null */
export function parseTime(input: string): TimeInfo | null {
  const s = input.trim()
  if (!s) return null
  let ms: number
  let wasMs = false
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s)
    // Ab 10^11 (Jahr 5138 in Sekunden) sind es Millisekunden
    wasMs = Math.abs(n) >= 1e11
    ms = wasMs ? n : n * 1000
  } else {
    // Datum ohne Zeitzone immer als Ortszeit lesen (auch «2026-12-02», das Date.parse sonst als UTC nimmt)
    const de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s)
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s)
    if (de || iso) {
      const [y, m, d, hh = '0', mm = '0', ss = '0'] = de ? [de[3], de[2], de[1], de[4], de[5], de[6]] : [iso![1], iso![2], iso![3], iso![4], iso![5], iso![6]]
      const date = new Date(2000, 0, 1)
      // setFullYear: sonst wird Jahr 50 zu 1950
      date.setFullYear(Number(y), Number(m) - 1, Number(d))
      date.setHours(Number(hh), Number(mm), Number(ss), 0)
      // 31.02. oder 25:00 ablehnen statt still umzurechnen
      if (date.getFullYear() !== Number(y) || date.getMonth() !== Number(m) - 1 || date.getDate() !== Number(d) || date.getHours() !== Number(hh) || Number(mm) > 59 || Number(ss) > 59) return null
      ms = date.getTime()
    } else ms = Date.parse(s.replace(' ', 'T'))
  }
  if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) return null
  return { ms, seconds: Math.floor(ms / 1000), iso: new Date(ms).toISOString(), wasMs }
}

/** «vor 3 Tagen» / «in 2 Stunden» */
export function relative(ms: number, now: number, lang: 'de' | 'en'): string {
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' })
  const diff = (ms - now) / 1000
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ]
  for (const [u, sec] of units) if (Math.abs(diff) >= sec || u === 'second') return rtf.format(Math.round(diff / sec), u)
  return ''
}
