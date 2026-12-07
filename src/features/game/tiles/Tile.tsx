import { memo, type CSSProperties } from 'react'
import type { TileSkin } from '@/features/cosmetics/types'
import { pipPoints } from './pips'
import styles from './Tile.module.css'

interface Props {
  /** pips of the first (top / left) half */
  a: number
  /** pips of the second (bottom / right) half */
  b: number
  orientation?: 'vertical' | 'horizontal'
  faceDown?: boolean
  /** skin variables from tileSkinVars(); inherited from the table when omitted */
  skinStyle?: CSSProperties
  pipShape?: 'dot' | 'ring'
  /** the skin's decorative layer, styled in Tile.module.css by [data-fx] */
  effect?: TileSkin['effect']
  className?: string
  title?: string
}

function Half({ value, y, ring }: { value: number; y: number; ring: boolean }) {
  return (
    <g transform={`translate(0 ${y})`}>
      {pipPoints(value).map(([cx, cy], i) =>
        ring ? (
          <circle key={i} cx={cx} cy={cy} r={8} fill="none" stroke="var(--tile-pip)" strokeWidth={4} />
        ) : (
          <circle key={i} cx={cx} cy={cy} r={9.5} fill="var(--tile-pip)" />
        ),
      )}
    </g>
  )
}

/** One domino. Logic-free: value in, picture out; appearance comes from CSS variables. */
export const Tile = memo(function Tile({ a, b, orientation = 'vertical', faceDown, skinStyle, pipShape = 'dot', effect, className, title }: Props) {
  const horizontal = orientation === 'horizontal'
  return (
    <div
      className={[styles.tile, horizontal ? styles.h : styles.v, faceDown && styles.down, className].filter(Boolean).join(' ')}
      // seed desyncs animated skins so a row of tiles doesn't flicker in lockstep
      data-fx={effect}
      style={{ ...skinStyle, '--tile-seed': (a * 7 + b) % 8, '--tile-flip': (a * 7 + b) % 2 ? -1 : 1 } as CSSProperties}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {/* blank halves can carry a picture from the skin (--tile-blank-art); empty otherwise */}
      {!faceDown && (a === 0 && b === 0
        ? <span className={styles.artFull} />
        : <>{a === 0 && <span className={styles.art} data-half="a" />}{b === 0 && <span className={styles.art} data-half="b" />}</>)}
      <svg viewBox={horizontal ? '0 0 200 100' : '0 0 100 200'} className={styles.svg}>
        {faceDown ? (
          <path d={horizontal ? 'M100 38 L112 50 L100 62 L88 50 Z' : 'M50 88 L62 100 L50 112 L38 100 Z'} fill="var(--tile-back-mark)" />
        ) : (
          <g transform={horizontal ? 'translate(0 100) rotate(-90)' : undefined}>
            <line x1={14} x2={86} y1={100} y2={100} stroke="var(--tile-divider)" strokeWidth={3} strokeLinecap="round" />
            <Half value={a} y={0} ring={pipShape === 'ring'} />
            <Half value={b} y={100} ring={pipShape === 'ring'} />
          </g>
        )}
      </svg>
    </div>
  )
})
