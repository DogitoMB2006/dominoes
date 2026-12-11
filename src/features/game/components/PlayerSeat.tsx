import { useShallow } from 'zustand/react/shallow'
import { Avatar } from '@/shared/ui/Avatar'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { useGameStore } from '../stores/gameStore'
import { useViewStore } from '../stores/viewStore'
import { sideOf } from '../engine/rules'
import styles from './PlayerSeat.module.css'

interface Props {
  seat: number
  /** 0 bottom (me, or seat 0 for a spectator), 1 right, 2 top, 3 left */
  position: 0 | 1 | 2 | 3
}

export function PlayerSeat({ seat, position }: Props) {
  const info = useGameStore((s) => s.snap?.seats.find((x) => x.seat === seat))
  const count = useGameStore((s) => s.snap?.counts[seat] ?? 0)
  const team = useGameStore((s) => sideOf(seat, s.snap?.players ?? 4))
  const mine = useGameStore((s) => s.snap?.mySeat === seat)
  const playing = useGameStore((s) => s.snap?.status === 'playing')
  const isTurn = useViewStore((s) => playing && s.displayTurn === seat)
  const passNonce = useViewStore((s) => s.passNonce[seat] ?? 0)
  const floats = useViewStore(useShallow((s) => s.floats.filter((f) => f.seat === seat)))
  const name = info?.username ?? '—'

  return (
    <div className={styles.seat} data-pos={position} data-turn={isTurn || undefined}>
      <div className={styles.who}>
        <span className={styles.avatarWrap} data-seat-anchor={seat}>
          <span className={styles.turnRing} aria-hidden />
          <Avatar name={name} ring={`var(--team-${team})`} size={position === 0 ? 40 : 46} active={isTurn} src={avatarUrl(info?.userId, info?.avatarVersion)} />
        </span>
        <span className={styles.meta}>
          <span className={styles.name}>{name}</span>
          <span className={styles.status}>{isTurn ? (mine ? 'Te toca' : 'Pensando…') : `${count} ${count === 1 ? 'ficha' : 'fichas'}`}</span>
        </span>
      </div>

      {!mine && (
        <div className={styles.fan} aria-hidden>
          {Array.from({ length: count }, (_, i) => <span key={i} className={styles.back} style={{ '--i': i } as React.CSSProperties} />)}
        </div>
      )}

      {passNonce > 0 && (
        <span key={passNonce} className={styles.pass} role="status">Paso</span>
      )}
      {floats.map((f) => (
        <span key={f.id} className={styles.float} role="status">{f.text}</span>
      ))}
    </div>
  )
}
