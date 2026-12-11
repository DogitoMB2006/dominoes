import { useGameStore } from '../stores/gameStore'
import { useViewStore } from '../stores/viewStore'
import { visualPosition } from '../engine/rules'
import styles from '../GamePage.module.css'

// one laurel branch: pairs of leaves splayed along an arc, from the stem up
const LEAVES = Array.from({ length: 18 }, (_, i) => {
  const deg = 92 - Math.floor(i / 2) * 15
  const out = i % 2 ? 1 : -1
  const a = (deg * Math.PI) / 180
  return { x: Math.cos(a) * (84 + out * 5), y: Math.sin(a) * (50 + out * 5), turn: deg - 90 + out * 32 }
})

/** What is printed on the cloth, and the lamp light that leans towards whoever is playing. */
export function FeltSurface({ mySeat, players }: { mySeat: number; players: 2 | 3 | 4 }) {
  const turn = useViewStore((s) => s.displayTurn)
  const playing = useGameStore((s) => s.snap?.status === 'playing')
  return (
    <div className={styles.surface} aria-hidden>
      <span className={styles.light} data-pos={playing && turn !== null ? visualPosition(turn, mySeat, players) : undefined} />
      <svg className={styles.emblem} viewBox="-104 -64 208 128" fill="none" stroke="currentColor" strokeWidth="2.2">
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`} fill="currentColor" stroke="none">
            {LEAVES.map((l) => <ellipse key={`${l.x}`} rx="7.5" ry="2.6" transform={`translate(${l.x} ${l.y}) rotate(${l.turn})`} />)}
          </g>
        ))}
        <Domino x={-19} y={9} pips={[[-22, -7], [-8, 7], [8, -7], [22, 7], [15, 0]]} />
        <Domino x={21} y={-9} pips={[[-15, 0], [8, -7], [22, -7], [8, 7], [22, 7]]} />
      </svg>
    </div>
  )
}

function Domino({ x, y, pips }: { x: number; y: number; pips: Array<[number, number]> }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-24)`}>
      <rect x="-30" y="-15" width="60" height="30" rx="5" />
      <path d="M0 -10V10" />
      {pips.map(([cx, cy]) => <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="2.6" fill="currentColor" stroke="none" />)}
    </g>
  )
}
