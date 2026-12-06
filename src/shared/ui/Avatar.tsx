import { useState } from 'react'
import styles from './Avatar.module.css'

interface Props {
  name: string
  /** ring color, usually var(--team-0|1) */
  ring?: string
  size?: number
  active?: boolean
  src?: string
}

export function Avatar({ name, ring = 'var(--ink-500)', size = 44, active, src }: Props) {
  const [failedSrc, setFailedSrc] = useState<string>()
  return (
    <span
      className={styles.avatar}
      data-active={active || undefined}
      style={{ '--ring': ring, '--size': `${size}px` } as React.CSSProperties}
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
      {src && failedSrc !== src && (
        <img className={styles.photo} src={src} alt="" decoding="async" onError={() => setFailedSrc(src)} />
      )}
    </span>
  )
}
