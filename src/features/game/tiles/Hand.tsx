import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Tile } from './Tile'
import { hi, legalEnds, lo } from '../engine/rules'
import type { End, TileCode } from '../engine/types'
import { useGameStore } from '../stores/gameStore'
import { rememberOrigin, useViewStore } from '../stores/viewStore'
import { playTile } from '../services/gameSession'
import { motionReduced } from '@/shared/prefs/prefsStore'
import { SPRING_EASING } from '../animations/placement'
import { tileSkinVars, cosmeticsFrom } from '@/features/cosmetics/registry'
import { useTileSkin } from '@/features/cosmetics/skinStore'
import type { TileSkin } from '@/features/cosmetics/types'
import styles from './Hand.module.css'

const EMPTY: TileCode[] = []

export function Hand() {
  const tiles = useGameStore((s) => s.snap?.myTiles ?? EMPTY)
  const handNo = useGameStore((s) => s.snap?.handNo ?? 0)
  const myTurn = useGameStore((s) => s.snap?.status === 'playing' && s.snap.turn === s.snap.mySeat)
  const left = useGameStore((s) => s.snap?.ends[0] ?? null)
  const right = useGameStore((s) => s.snap?.ends[1] ?? null)
  const forced = useGameStore((s) => s.snap?.forcedTile ?? null)
  const equipped = useGameStore((s) => s.snap?.seats.find((x) => x.seat === s.snap?.mySeat)?.equipped)
  const inFlight = useViewStore((s) => s.inFlight)
  const choosing = useViewStore((s) => s.endChoice?.tile ?? null)

  const skin = useTileSkin(cosmeticsFrom(equipped).tileSkin)
  const skinStyle = useMemo(() => tileSkinVars(skin), [skin])
  const sorted = useMemo(() => [...tiles].sort((a, b) => hi(b) - hi(a) || lo(b) - lo(a)), [tiles])

  // the tiles that stay slide together when one leaves
  const handRef = useRef<HTMLDivElement>(null)
  const spots = useRef({ hand: 0, width: 0, at: new Map<string, [number, number]>() })
  useLayoutEffect(() => {
    const el = handRef.current
    if (!el) return
    const last = spots.current
    const at = new Map<string, [number, number]>()
    const slide = last.hand === handNo && last.width === el.clientWidth && !motionReduced()
    for (const tile of el.querySelectorAll<HTMLElement>('[data-tile]')) {
      const key = tile.dataset.tile!
      const was = last.at.get(key)
      at.set(key, [tile.offsetLeft, tile.offsetTop])
      const dx = was ? was[0] - tile.offsetLeft : 0
      const dy = was ? was[1] - tile.offsetTop : 0
      if (slide && (dx || dy)) tile.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration: 280, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' })
    }
    spots.current = { hand: handNo, width: el.clientWidth, at }
  }, [sorted, handNo])

  return (
    <div ref={handRef} className={styles.hand} key={handNo} role="group" aria-label={myTurn ? 'Tu mano. Te toca jugar.' : 'Tu mano'}>
      {sorted.map((t, i) => {
        const ends = myTurn && inFlight === null ? legalEnds(t, [left, right], forced) : []
        // both ends showing the same number give the same result: no need to ask
        const options: End[] = ends.length === 2 && left === right ? ['right'] : ends
        return (
          <HandTile
            key={t}
            tile={t}
            index={i}
            options={options}
            myTurn={myTurn && inFlight === null}
            sent={inFlight === t}
            selected={choosing === t}
            skinStyle={skinStyle}
            pipShape={skin.pipShape}
            effect={skin.effect}
          />
        )
      })}
    </div>
  )
}

interface HandTileProps {
  tile: TileCode
  index: number
  options: End[]
  myTurn: boolean
  sent: boolean
  selected: boolean
  skinStyle: React.CSSProperties
  pipShape: 'dot' | 'ring'
  effect: TileSkin['effect']
}

const HandTile = memo(function HandTile({ tile, index, options, myTurn, sent, selected, skinStyle, pipShape, effect }: HandTileProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const playable = options.length > 0

  function commit(end: End) {
    if (ref.current) rememberOrigin(tile, ref.current.getBoundingClientRect())
    void playTile(tile, end)
  }

  function nudge() {
    if (!ref.current || motionReduced()) return
    ref.current.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }],
      { duration: 280, easing: 'ease-out' },
    )
  }

  function onClick() {
    if (suppressClick.current) return void (suppressClick.current = false)
    if (!playable) return nudge()
    if (options.length === 1) return commit(options[0]!)
    useViewStore.setState((s) => ({ endChoice: s.endChoice?.tile === tile ? null : { tile, ends: options } }))
  }

  function springBack(el: HTMLElement) {
    const current = el.style.transform
    el.style.transform = ''
    if (current && !motionReduced()) el.animate([{ transform: current }, { transform: 'none' }], { duration: 420, easing: SPRING_EASING })
  }

  // the server refused a dragged tile: bring it back
  useEffect(() => {
    if (!sent && ref.current && !drag.current) springBack(ref.current)
  }, [sent])

  return (
    <button
      ref={ref}
      type="button"
      className={styles.tile}
      style={{ '--i': index } as React.CSSProperties}
      data-playable={playable || undefined}
      data-dim={(myTurn && !playable) || undefined}
      data-tile={tile}
      data-sent={sent || undefined}
      data-selected={selected || undefined}
      aria-label={`${hi(tile)} y ${lo(tile)}${playable ? ', se puede jugar' : ''}`}
      aria-pressed={selected || undefined}
      onClick={onClick}
      onPointerDown={(e) => {
        if (!playable || e.button !== 0) return
        drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        const el = ref.current
        if (!d || !el || d.id !== e.pointerId) return
        const dx = e.clientX - d.x
        const dy = e.clientY - d.y
        if (!d.moved && Math.hypot(dx, dy) < 8) return
        if (!d.moved) {
          d.moved = true
          el.setPointerCapture(e.pointerId)
          if (options.length === 2) useViewStore.setState({ endChoice: { tile, ends: options } })
        }
        el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.04}deg) scale(1.08)`
      }}
      onPointerUp={(e) => {
        const d = drag.current
        const el = ref.current
        drag.current = null
        if (!d?.moved || !el) return
        suppressClick.current = true
        const dropped = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n instanceof HTMLElement && n.dataset.end) as HTMLElement | undefined
        const lifted = e.clientY - d.y < -60
        if (dropped) {
          commit(dropped.dataset.end as End)
        } else if (lifted && options.length === 1) {
          commit(options[0]!)
        } else {
          springBack(el)
        }
      }}
      onPointerCancel={() => {
        drag.current = null
        if (ref.current) springBack(ref.current)
      }}
    >
      <Tile a={hi(tile)} b={lo(tile)} skinStyle={skinStyle} pipShape={pipShape} effect={effect} />
    </button>
  )
})
