import type { MessageKey } from '../i18n/de'
import type { Translate } from '../i18n/i18n'
import type { Candidate, Layer } from './detect'

/** «Caesar · Verschiebung 3» */
export function candidateTitle(c: Candidate | Layer, t: Translate): string {
  if ('layers' in c && c.layers) return c.layers.map((l) => candidateTitle(l, t)).join(' → ')
  const m = t(`detect.m.${c.method}` as MessageKey)
  if (c.method === 'caesar') return `${m} · ${t('detect.p.shift', { n: c.params.shift })}`
  if (c.method === 'vigenere') return `${m} · ${t('detect.p.key', { k: c.params.key })}`
  if (c.method === 'affine') return `${m} · ${t('detect.p.ab', { a: c.params.a, b: c.params.b })}`
  if (c.method === 'railfence') return `${m} · ${t('detect.p.rails', { n: c.params.rails })}`
  if (c.method === 'number') return `${m} · ${t('detect.p.base', { b: c.params.base })}`
  return m
}
