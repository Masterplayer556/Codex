/** Prozent mit einer Nachkommastelle, Dezimalpunkt; Extremwerte als «> 99.9 %» / «< 0.1 %». */
export function formatPercent(p: number): string {
  const v = p * 100
  if (v >= 99.95) return '> 99.9 %'
  if (v < 0.05) return '< 0.1 %'
  return `${v.toFixed(1)} %`
}
