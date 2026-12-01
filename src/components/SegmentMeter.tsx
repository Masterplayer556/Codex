/** Leuchtbalken aus Segmenten (z. B. Wahrscheinlichkeit 0–1). Nur Dekoration – der Wert steht daneben als Text. */
export function SegmentMeter({ value, segments = 20 }: { value: number; segments?: number }) {
  const on = Math.round(Math.max(0, Math.min(1, value)) * segments)
  return (
    <span className="seg-meter" aria-hidden="true">
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={i < on ? 'is-on' : undefined} />
      ))}
    </span>
  )
}
