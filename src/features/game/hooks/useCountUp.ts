import { useEffect, useRef, useState } from 'react'
import { motionReduced } from '@/shared/prefs/prefsStore'

/** Animates a number toward `value` with one rAF loop; jumps when motion is reduced. */
export function useCountUp(value: number, durationMs = 900) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const start = from.current
    if (start === value || motionReduced()) {
      from.current = value
      setShown(value)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / durationMs)
      const eased = 1 - (1 - p) ** 3
      const v = Math.round(start + (value - start) * eased)
      from.current = v
      setShown(v)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, durationMs])

  return shown
}
