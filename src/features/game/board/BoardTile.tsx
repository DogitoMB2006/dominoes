import { memo, useLayoutEffect, useRef, useState } from 'react'
import { Tile } from '../tiles/Tile'
import { flipIn, flyIn } from '../animations/placement'
import { takeOrigin } from '../stores/viewStore'
import { sfx } from '../audio/sfx'
import { placementFor, tileSkinVars } from '@/features/cosmetics/registry'
import { useTileSkin } from '@/features/cosmetics/skinStore'
import type { PlayerCosmetics } from '@/features/cosmetics/types'
import type { LaidTile } from './layoutChain'
import styles from './Board.module.css'

interface Props {
  laid: LaidTile
  unit: number
  /** offset of the layout's center, tile units */
  cx: number
  cy: number
  animate: boolean
  mine: boolean
  cosmetics: PlayerCosmetics
  onLand: (x: number, y: number) => void
}

export const BoardTile = memo(function BoardTile({ laid, unit, cx, cy, animate, mine, cosmetics, onLand }: Props) {
  const flyRef = useRef<HTMLDivElement>(null)
  const flipRef = useRef<HTMLDivElement>(null)
  const skin = useTileSkin(cosmetics.tileSkin)
  // set at mount: later renders must not pull the back face out mid-flip; dropped once it is hidden
  const [withBack, setWithBack] = useState(animate && !mine)

  // runs once, on mount: a freshly played tile flies from its origin
  const flown = useRef(false)
  useLayoutEffect(() => {
    // ref guard: StrictMode re-runs mount effects, a tile must fly only once
    if (!animate || !flyRef.current || flown.current) return
    flown.current = true
    const anim = placementFor(cosmetics.placement)
    const from = takeOrigin(laid.p.t) ?? document.querySelector(`[data-seat-anchor="${laid.p.s}"]`)?.getBoundingClientRect()
    const land = () => {
      sfx.play('place')
      onLand(laid.x, laid.y)
    }
    if (!from) {
      setWithBack(false)
      return land()
    }
    flyIn({ el: flyRef.current, from, rotation: laid.rot, unit, anim, onLand: land })
    const back = flipRef.current?.lastElementChild
    if (!mine && back instanceof HTMLElement) flipIn(flipRef.current!, back, anim.durationMs)
    if (!mine) setTimeout(() => setWithBack(false), anim.durationMs)
  }, [])

  return (
    <div
      className={styles.slot}
      style={{
        width: unit * 2,
        height: unit,
        transform: `translate(${(laid.x - cx) * unit - unit}px, ${(laid.y - cy) * unit - unit / 2}px)`,
        '--i': laid.p.o,
      } as React.CSSProperties}
    >
      <div ref={flyRef} className={styles.fly}>
        <div className={styles.rot} style={{ transform: `rotate(${laid.rot}deg)` }}>
          <div ref={flipRef} className={styles.flip}>
            <Tile a={laid.first} b={laid.second} orientation="horizontal" skinStyle={tileSkinVars(skin)} pipShape={skin.pipShape} effect={skin.effect} className={styles.face} />
            {withBack && <Tile a={0} b={0} orientation="horizontal" faceDown skinStyle={tileSkinVars(skin)} effect={skin.effect} className={styles.back} />}
          </div>
        </div>
      </div>
    </div>
  )
})
