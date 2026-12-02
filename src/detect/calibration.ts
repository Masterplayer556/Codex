/**
 * Kalibrierung für kurze Eingaben: Bei wenigen Zeichen sagt das Sprachmodell wenig aus,
 * die Unterschiede der Log-Werte werden darum gedämpft (Temperatur). Ab CALIBRATION_CHARS Zeichen wirkt nichts mehr.
 * Eigenes Modul, damit die Startseite es ohne das Sprachmodell laden kann.
 */
export const CALIBRATION_CHARS = 24
const MIN_WEIGHT = 0.3

export function calibrationWeight(input: string): number {
  const n = input.replace(/\s/g, '').length
  return Math.min(1, Math.max(MIN_WEIGHT, n / CALIBRATION_CHARS))
}
