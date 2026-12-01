import { parseCode } from '../../ciphers/pigpen'
import type { MessageKey } from '../../i18n/de'
import type { Translate } from '../../i18n/i18n'

/** Beschreibung eines Symbols für Screenreader, z. B. «Raster oben links mit Punkt». */
export function symbolLabel(code: string, t: Translate): string {
  const s = parseCode(code)
  if (!s) return code
  const base =
    s.shape === 'grid'
      ? `${t('pigpen.grid')} ${t(`pigpen.pos.${s.r}${s.c}` as MessageKey)}`
      : `${t('pigpen.x')} ${t(`pigpen.dir.${s.dir}` as MessageKey)}`
  return s.dot ? `${base} ${t('pigpen.dot')}` : base
}
