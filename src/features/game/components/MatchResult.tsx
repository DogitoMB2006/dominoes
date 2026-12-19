import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Avatar } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { IconCoins } from '@/shared/ui/icons'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { usePrefs } from '@/shared/prefs/prefsStore'
import { sideOf } from '../engine/rules'
import type { GameSnapshot, HandResult, SeatInfo } from '../engine/types'
import { useCountUp } from '../hooks/useCountUp'
import { Confetti } from '../effects/Confetti'
import ribbon from '../assets/win-ribbon.webp'
import dice from '../assets/win-dice.webp'
import laurelL from '../assets/win-laurel-l.webp'
import laurelR from '../assets/win-laurel-r.webp'
import styles from './MatchResult.module.css'

/** Final screen of a match: animated banner for the winners, every side with its players and score. */
export function MatchResult({ snap, result }: { snap: GameSnapshot; result: HandResult }) {
  const effects = usePrefs((s) => s.effects)
  const navigate = useNavigate()
  const watching = snap.mySeat === null
  const myTeam = watching ? null : sideOf(snap.mySeat!, snap.players)
  const winner = snap.winnerTeam
  const weWon = !watching && winner === myTeam
  const forfeited = result.reason === 'forfeit'
  const nameOf = (seat: number) => snap.seats.find((s) => s.seat === seat)?.username ?? '—'
  const sides = snap.scores
    .map((score, team) => ({ team, score, members: snap.seats.filter((s) => sideOf(s.seat, snap.players) === team) }))
    .sort((a, b) => Number(b.team === winner) - Number(a.team === winner))
  const winnerNames = sides[0]?.members.map((m) => m.username).join(' y ')

  return (
    <div className={styles.scrim} data-won={weWon || undefined}>
      {weWon && !forfeited && effects && <Confetti team={myTeam!} />}
      <section className={styles.stage} role="dialog" aria-modal="false" aria-labelledby="match-title">
        {weWon ? (
          <h2 id="match-title" className={styles.banner}>
            <span className="visually-hidden">¡Partida ganada!</span>
            <img className={styles.laurelL} src={laurelL} alt="" aria-hidden />
            <img className={styles.laurelR} src={laurelR} alt="" aria-hidden />
            <img className={styles.dice} src={dice} alt="" aria-hidden />
            <img className={styles.ribbon} src={ribbon} alt="" aria-hidden />
          </h2>
        ) : (
          <h2 id="match-title" className={styles.title}>
            {watching ? (winner === null ? 'Partida terminada' : `${snap.players === 4 ? 'Ganan' : 'Gana'} ${winnerNames}`) : 'Partida perdida'}
          </h2>
        )}

        {forfeited && (
          <p className={styles.note}>
            {result.forfeitedSeat === snap.mySeat ? 'Abandonaste la partida.' : `${nameOf(result.forfeitedSeat ?? -1)} abandonó la partida.`}
          </p>
        )}

        {!watching && result.coins && <Reward amount={result.coins[snap.mySeat!] ?? 0}
          forfeited={forfeited} quit={result.forfeitedSeat === snap.mySeat} />}

        <div className={styles.card} role="group" aria-label="Marcador final" data-sides={sides.length}>
          {sides.map((side, i) => (
            <Side key={side.team} {...side} winner={side.team === winner} mine={side.team === myTeam} order={i} />
          ))}
        </div>

        <Button size="lg" className={styles.back} onClick={() => navigate(`/sala/${snap.room.id}`, { viewTransition: true })}>
          Volver a la sala
        </Button>
      </section>
    </div>
  )
}

/** What this match paid: counts up after the score card lands. Zero outside a forfeit means today's limit. */
function Reward({ amount, forfeited, quit }: { amount: number; forfeited: boolean; quit: boolean }) {
  const [landed, setLanded] = useState(false)
  useEffect(() => { const t = setTimeout(() => setLanded(true), 1100); return () => clearTimeout(t) }, [])
  const shown = useCountUp(landed ? amount : 0, 700)
  if (quit || (forfeited && amount === 0)) return null
  return (
    <p className={styles.reward} data-empty={amount === 0 || undefined}>
      <IconCoins size={20} />
      {amount > 0 ? <span className={styles.rewardValue} aria-hidden>+{shown}</span> : 'Límite diario de monedas alcanzado'}
      {amount > 0 && <span className="visually-hidden">Ganaste {amount} monedas</span>}
    </p>
  )
}

function Side({ team, score, members, winner, mine, order }: {
  team: number; score: number; members: SeatInfo[]; winner: boolean; mine: boolean; order: number
}) {
  // starts at 0 and counts once the card has landed
  const [landed, setLanded] = useState(false)
  useEffect(() => { const t = setTimeout(() => setLanded(true), 750); return () => clearTimeout(t) }, [])
  const shown = useCountUp(landed ? score : 0, 900)
  const label = members.map((m) => m.username).join(' y ')

  return (
    <div className={styles.side} data-winner={winner || undefined} data-mine={mine || undefined} style={{ '--i': order } as React.CSSProperties}>
      <ul className={styles.members}>
        {members.map((m) => (
          <li key={m.seat} className={styles.member}>
            <Avatar name={m.username} ring={winner ? 'var(--win-gold)' : `var(--team-${team})`} size={44} src={avatarUrl(m.userId, m.avatarVersion)} />
            <span className={styles.name}>{m.username}</span>
          </li>
        ))}
      </ul>
      <span className={styles.score} aria-hidden>{shown}</span>
      <span className="visually-hidden">{label}: {score} puntos{winner ? ', ganadores' : ''}</span>
    </div>
  )
}
