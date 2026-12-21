import { useEffect, useState } from 'react'
import { useGameStore } from '../stores/gameStore'

/** Whole seconds until the server moves on by itself, null while `active` is false. */
export function useSecondsLeft(active: boolean, max = 30) {
  const endsAt = useGameStore((s) => s.endsAt)
  const [seconds, setSeconds] = useState<number | null>(null)
  useEffect(() => {
    if (!active || endsAt === null) return setSeconds(null)
    const tick = () => setSeconds(Math.min(max, Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))))
    tick()
    const id = setInterval(tick, 200)
    return () => clearInterval(id)
  }, [active, endsAt, max])
  return seconds
}
