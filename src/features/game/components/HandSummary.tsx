import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { usePrefs } from '@/shared/prefs/prefsStore'
import { Tile } from '../tiles/Tile'
import { hi, lo } from '../engine/rules'
import type { HandResult } from '../engine/types'
import { useGameStore } from '../stores/gameStore'
import { useViewStore } from '../stores/viewStore'
import { dealNextHand, leaveForfeitedMatch } from '../services/gameSession'
import { useCountUp } from '../hooks/useCountUp'
import { Confetti } from '../effects/Confetti'
import styles from './HandSummary.module.css'

function headline(r: HandResult) {
  if (r.reason === 'target') return 'Pase corrido de cierre'
  if (r.reason === 'tranca') return r.winnerTeam === null ? 'Tranca empatada' : 'Tranca'
  return r.capicua ? '¡Capicúa!' : '¡Dominó!'
}

export function HandSummary() {
  const visible = useViewStore((s) => s.summaryVisible)
  const snap = useGameStore((s) => s.snap)
  const effects = usePrefs((s) => s.effects)
  const navigate = useNavigate()
  const [dealing, setDealing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const result = snap?.lastHand
  const points = useCountUp(visible && result ? result.points : 0, 1100)
  if (!visible || !snap || !result) return null

  const myTeam = snap.players === 2 ? snap.mySeat : snap.mySeat % 2
  const nameOf = (seat: number) => snap.seats.find((s) => s.seat === seat)?.username ?? '—'
  const finished = snap.status === 'finished'
  const forfeited = result.reason === 'forfeit'
  const weWon = (finished ? snap.winnerTeam : result.winnerTeam) === myTeam
  const winnerName =
    result.winnerTeam === null ? null : snap.players === 2 ? nameOf(result.winnerTeam) : weWon ? 'Nosotros' : 'Ellos'

  return (
    <div className={styles.scrim}>
      {finished && weWon && effects && <Confetti team={myTeam} />}
      <section className={styles.sheet} role="dialog" aria-modal="false" aria-labelledby="hand-title" data-won={weWon || undefined}>
        {finished ? (
          <h2 id="hand-title" className={styles.title}>{weWon ? 'Partida ganada' : 'Partida perdida'}</h2>
        ) : (
          <h2 id="hand-title" className={styles.title}>{headline(result)}</h2>
        )}
        <p className={styles.sub}>
          {forfeited ? (
            <>
              {result.forfeitedSeat === snap.mySeat ? 'Abandonaste la partida.' : `${nameOf(result.forfeitedSeat ?? -1)} abandonó la partida.`}
              {weWon && ' Al volver al inicio se cerrará la sala.'}
            </>
          ) : (
            <>
              {finished && `${snap.scores[0]} – ${snap.scores[1]} · `}
              {winnerName ? (
                <>{winnerName} {snap.players === 4 ? 'suman' : 'suma'} <strong className={styles.points}>{points}</strong> puntos</>
              ) : 'Nadie suma en esta mano'}
            </>
          )}
        </p>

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
          {forfeited ? (
            <Button size="lg" loading={leaving} onClick={async () => {
              setLeaving(true)
              if (await leaveForfeitedMatch(snap.id)) navigate('/', { replace: true, viewTransition: true })
              setLeaving(false)
            }}>
              Volver al inicio
            </Button>
          ) : finished ? (
            <Button size="lg" onClick={() => navigate(`/sala/${snap.room.id}`, { viewTransition: true })}>Volver a la sala</Button>
          ) : (
            <Button size="lg" loading={dealing} onClick={async () => { setDealing(true); await dealNextHand(); setDealing(false) }}>
              Repartir la siguiente
            </Button>
          )}
        </div>
      </section>
    </div>
  )
}
