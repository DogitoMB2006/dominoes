import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Tile } from '../tiles/Tile'
import { hi, lo, sideOf } from '../engine/rules'
import type { HandResult } from '../engine/types'
import { useGameStore } from '../stores/gameStore'
import { useViewStore } from '../stores/viewStore'
import { dealNextHand } from '../services/gameSession'
import { useSecondsLeft } from '../hooks/useSecondsLeft'
import { useCountUp } from '../hooks/useCountUp'
import { MatchResult } from './MatchResult'
import styles from './HandSummary.module.css'

function headline(r: HandResult) {
  if (r.reason === 'target') return 'Pase corrido de cierre'
  if (r.reason === 'tranca') return r.winnerTeam === null ? 'Tranca empatada' : 'Tranca'
  return r.capicua ? '¡Capicúa!' : '¡Dominó!'
}

export function HandSummary() {
  const visible = useViewStore((s) => s.summaryVisible)
  const snap = useGameStore((s) => s.snap)
  const [dealing, setDealing] = useState(false)
  const result = snap?.lastHand
  const points = useCountUp(visible && result ? result.points : 0, 1100)
  const seconds = useSecondsLeft(visible && snap?.status === 'hand_over')
  if (!visible || !snap || !result) return null
  if (snap.status === 'finished') return <MatchResult snap={snap} result={result} />

  const watching = snap.mySeat === null
  const myTeam = snap.mySeat === null ? null : sideOf(snap.mySeat, snap.players)
  const nameOf = (seat: number) => snap.seats.find((s) => s.seat === seat)?.username ?? '—'
  const forfeited = result.reason === 'forfeit'
  const weWon = !watching && result.winnerTeam === myTeam
  const winnerName =
    result.winnerTeam === null ? null : snap.players !== 4 ? nameOf(result.winnerTeam) : watching ? (result.winnerTeam === 0 ? 'Pareja A' : 'Pareja B') : weWon ? 'Nosotros' : 'Ellos'

  return (
    <div className={styles.scrim}>
      <section className={styles.sheet} role="dialog" aria-modal="false" aria-labelledby="hand-title">
        <header className={styles.resultHead}>
          <div>
            <h2 id="hand-title" className={styles.title}>
              {headline(result)}
            </h2>
            <p className={styles.sub}>
              {forfeited ? (
                result.forfeitedSeat === snap.mySeat ? 'Abandonaste la partida.' : `${nameOf(result.forfeitedSeat ?? -1)} abandonó la partida. Su asiento queda libre.`
              ) : winnerName ? (
                <>{winnerName} {snap.players === 4 && !watching ? 'suman' : 'suma'} <strong className={styles.points}>{points}</strong> puntos</>
              ) : 'Nadie suma en esta mano'}
            </p>
          </div>
        </header>

        {!forfeited && (
          <ul className={styles.hands}>
            {result.hands.map((tiles, seat) => (
              <li key={seat} className={styles.handRow} data-winner={seat === result.winnerSeat || undefined} style={{ '--i': seat } as React.CSSProperties}>
                <span className={styles.who}>
                  {nameOf(seat)}
                  {seat === snap.mySeat && <span className={styles.you}> (tú)</span>}
                </span>
                <span className={styles.mini}>
                  {tiles.length === 0 ? <span className={styles.out}>Sin fichas</span> : tiles.map((t) => <Tile key={t} a={hi(t)} b={lo(t)} className={styles.miniTile} />)}
                </span>
                <span className={styles.sum}>{result.sums[seat]}</span>
              </li>
            ))}
          </ul>
        )}

        {result.bonus > 0 && <p className={styles.bonus}>Incluye capicúa +{result.bonus}</p>}

        <div className={styles.actions}>
          {watching ? (
            <p className={styles.sub}>Siguiente mano{seconds !== null && <span className={styles.countdown}> en {seconds} s</span>}</p>
          ) : (<>
            <Button size="lg" loading={dealing} onClick={async () => { setDealing(true); await dealNextHand(); setDealing(false) }}>
              Repartir la siguiente
            </Button>
            {seconds !== null && <p className={styles.countdown}>Se reparte sola en {seconds} s</p>}
          </>)}
        </div>
      </section>
    </div>
  )
}
