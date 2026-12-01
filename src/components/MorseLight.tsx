import { useEffect, useRef } from 'react'
import type { Segment } from '../converters/morse'
import { useT } from '../i18n/useT'

interface Props {
  timeline: Segment[]
  /** Startzeit (performance.now), damit Licht und Ton synchron laufen */
  startAt: number
  onClose: () => void
}

type WakeLockNavigator = Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }

/** Ganzer Bildschirm blinkt im Morse-Takt. Direktes DOM-Update pro Frame, ohne React-Renders. */
export function MorseLight({ timeline, startAt, onClose }: Props) {
  const t = useT()
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const ends: { end: number; on: boolean }[] = []
    let acc = 0
    for (const s of timeline) {
      acc += s.ms
      ends.push({ end: acc, on: s.on })
    }
    let raf = 0
    let i = 0
    const frame = (now: number) => {
      const el = ref.current
      const elapsed = now - startAt
      if (elapsed >= acc) return onClose()
      while (i < ends.length && ends[i].end <= elapsed) i++
      const on = elapsed >= 0 && i < ends.length && ends[i].on
      if (el) el.dataset.on = on ? '1' : '0'
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    // Bildschirm während des Blinkens wach halten
    let lock: { release: () => Promise<void> } | null = null
    ;(navigator as WakeLockNavigator).wakeLock?.request('screen').then(
      (l) => (lock = l),
      () => undefined,
    )
    return () => {
      cancelAnimationFrame(raf)
      void lock?.release()
    }
  }, [timeline, startAt, onClose])

  useEffect(() => {
    ref.current?.focus()
  }, [])

  return (
    <button ref={ref} type="button" className="morse-light" data-on="0" aria-label={t('morse.lightStop')} onClick={onClose}>
      <span className="morse-light__hint">{t('morse.lightStop')}</span>
    </button>
  )
}
