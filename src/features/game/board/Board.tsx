import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useGameStore } from '../stores/gameStore'
import { useViewStore } from '../stores/viewStore'
import { playTile } from '../services/gameSession'
import { cosmeticsFrom, DEFAULT_COSMETICS } from '@/features/cosmetics/registry'
import { ensureTileSkins } from '@/features/cosmetics/skinStore'
import type { PlayerCosmetics } from '@/features/cosmetics/types'
import type { Placement } from '../engine/types'
import { halfWidthFor, layoutChain } from './layoutChain'
import { BoardTile } from './BoardTile'
import { useElementSize } from '../hooks/useElementSize'
import styles from './Board.module.css'

const EMPTY: Placement[] = []
const MAX_UNIT = 40
const PAD = 1.2

export function Board() {
  const board = useGameStore((s) => s.snap?.board ?? EMPTY)
  const seats = useGameStore((s) => s.snap?.seats)
  const mySeat = useGameStore((s) => s.snap?.mySeat ?? 0)
  const mood = useViewStore((s) => s.boardMood)
  const endChoice = useViewStore((s) => s.endChoice)
  const [ref, size] = useElementSize<HTMLDivElement>()

  const layout = useMemo(() => layoutChain(board, halfWidthFor(size.width, size.height, MAX_UNIT, PAD)), [board, size.width, size.height])
  const cosmetics = useMemo(() => {
    const map: Record<number, PlayerCosmetics> = {}
    seats?.forEach((s) => { map[s.seat] = cosmeticsFrom(s.equipped) })
    return map
  }, [seats])
  // one request for every player's skin instead of one per tile
  useEffect(() => { void ensureTileSkins(Object.values(cosmetics).map((c) => c.tileSkin)) }, [cosmetics])

  // Tiles present on first paint (or after a reload) appear in place; later ones fly in.
  const known = useRef<Set<number> | null>(null)
  if (board.length === 0) known.current = new Set()
  useEffect(() => {
    known.current = new Set(board.map((p) => p.t))
  }, [board])

  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([])
  const rippleId = useRef(0)
  const onLand = useCallback((x: number, y: number) => {
    const id = ++rippleId.current
    setRipples((r) => [...r, { id, x, y }])
    setTimeout(() => setRipples((r) => r.filter((p) => p.id !== id)), 800)
  }, [])

  const unit = Math.max(
    10,
    Math.min(MAX_UNIT, size.width / (layout.maxX - layout.minX + PAD * 2), size.height / (layout.maxY - layout.minY + PAD * 2)),
  )
  const cx = (layout.minX + layout.maxX) / 2
  const cy = (layout.minY + layout.maxY) / 2
  const toPx = (x: number, y: number) => `translate(${(x - cx) * unit}px, ${(y - cy) * unit}px)`

  return (
    <div ref={ref} className={styles.board} data-mood={mood}>
      <div className={styles.origin}>
        {layout.tiles.map((laid) => (
          <BoardTile
            key={laid.p.t}
            laid={laid}
            unit={unit}
            cx={cx}
            cy={cy}
            animate={known.current !== null && !known.current.has(laid.p.t)}
            mine={laid.p.s === mySeat}
            cosmetics={cosmetics[laid.p.s] ?? DEFAULT_COSMETICS}
            onLand={onLand}
          />
        ))}
        {ripples.map((r) => (
          <span key={r.id} className={styles.ripple} style={{ transform: toPx(r.x, r.y), '--u': `${unit}px` } as React.CSSProperties} />
        ))}
        {endChoice && layout.anchors &&
          endChoice.ends.map((end) => (
            <button
              key={end}
              type="button"
              className={styles.anchor}
              style={{ transform: toPx(layout.anchors![end].x, layout.anchors![end].y), '--u': `${unit}px` } as React.CSSProperties}
              data-end={end}
              onClick={() => void playTile(endChoice.tile, end)}
              aria-label={end === 'left' ? 'Jugar en el extremo izquierdo' : 'Jugar en el extremo derecho'}
            />
          ))}
      </div>
      {mood === 'capicua' && <div className={styles.sweep} aria-hidden />}
    </div>
  )
}
