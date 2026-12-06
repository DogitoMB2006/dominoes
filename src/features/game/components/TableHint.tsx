import { useGameStore } from '../stores/gameStore'
import styles from '../GamePage.module.css'

/** Only shown on an empty board: who leads and with what. */
export function TableHint() {
  const empty = useGameStore((s) => s.snap?.board.length === 0 && s.snap.status === 'playing')
  const turn = useGameStore((s) => s.snap?.turn)
  const mySeat = useGameStore((s) => s.snap?.mySeat)
  const forced = useGameStore((s) => s.snap?.forcedTile ?? null)
  const name = useGameStore((s) => s.snap?.seats.find((x) => x.seat === s.snap?.turn)?.username)
  if (!empty) return null
  const what = forced !== null ? ` con el ${Math.floor(forced / 10)}-${forced % 10}` : ''
  return <p className={styles.hint}>{turn === mySeat ? `Te toca salir${what}` : `Sale ${name ?? '…'}${what}`}</p>
}
