import type { HistoryEntry } from './types'
import type { Translate } from '../i18n/i18n'
import { href } from '../lib/router'
import { TOOLS } from '../tools/registry'

/** Datum und Zeit in der App-Sprache (die App setzt <html lang>) */
export const formatDateTime = (ts: number) =>
  new Date(ts).toLocaleString(typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en-GB' : 'de-CH', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** «Caesar −3», «Vigenère «KEY»», «Erkennung» … */
export function describeEntry(e: HistoryEntry, t: Translate): string {
  if (e.tool === 'detect') return t('detect.title')
  const tool = TOOLS.find((x) => x.id === e.tool)
  const name = tool ? t(tool.name) : e.tool
  const p = e.params
  switch (e.tool) {
    case 'caesar':
      return e.mode === 'crack' ? `${name} · ${t('mode.crack')}` : `${name} ${e.mode === 'decrypt' ? '−' : '+'}${p.shift ?? ''}`
    case 'vigenere':
      return e.mode === 'crack' ? `${name} · ${t('mode.crack')}` : `${name} «${p.key ?? ''}»`
    case 'railfence':
      return e.mode === 'crack' ? `${name} · ${t('mode.crack')}` : `${name} · ${t('crack.rails', { n: p.rails ?? '' })}`
    case 'playfair':
      return `${name} «${p.key ?? ''}»`
    case 'pigpen':
      return `${name} · ${t(p.variant === 'alternate' ? 'pigpen.alternate' : 'pigpen.classic')}`
    case 'morse':
      return `${name} · ${t(e.mode === 'toText' ? 'morse.toText' : 'morse.toMorse')}`
    default:
      return name
  }
}

/** Pfad zum Wiederöffnen eines Eintrags */
export function entryHref(e: HistoryEntry): string {
  if (e.tool === 'detect') return href('/', { q: e.input, run: '1' })
  if (e.tool === 'graph') return '#/calc/graph?' + (e.params.f ?? '').split('|').filter(Boolean).map((f) => 'f=' + encodeURIComponent(f)).join('&')
  const tool = TOOLS.find((x) => x.id === e.tool)
  return href(tool?.path ?? '/', e.params)
}
