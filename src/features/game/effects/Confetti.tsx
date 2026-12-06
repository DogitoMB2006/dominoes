import { useMemo } from 'react'
import styles from './Confetti.module.css'

/** CSS-only confetti in the winning team's color; mounts once, ~50 nodes, no canvas. */
export function Confetti({ team }: { team: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 50 }, (_, i) => ({
        x: Math.random() * 100,
        delay: Math.random() * 600,
        drift: (Math.random() - 0.5) * 160,
        spin: 360 + Math.random() * 720,
        dur: 1800 + Math.random() * 1400,
        tone: i % 3,
      })),
    [],
  )
  return (
    <div className={styles.layer} aria-hidden style={{ '--c': `var(--team-${team})` } as React.CSSProperties}>
      {pieces.map((p, i) => (
        <span
          key={i}
          className={styles.piece}
          data-tone={p.tone}
          style={{ left: `${p.x}%`, '--d': `${p.delay}ms`, '--x': `${p.drift}px`, '--r': `${p.spin}deg`, '--t': `${p.dur}ms` } as React.CSSProperties}
        />
      ))}
    </div>
  )
}
