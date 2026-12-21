import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { Avatar } from '@/shared/ui/Avatar'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { useGameStore } from '../stores/gameStore'
import { useViewStore } from '../stores/viewStore'
import { sideOf } from '../engine/rules'
import { useSecondsLeft } from '../hooks/useSecondsLeft'
import { refreshTable } from '../services/gameSession'
import { RemovePlayerDialog } from '@/features/rooms/RemovePlayerDialog'
import styles from './PlayerSeat.module.css'

interface Props {
  seat: number
  /** 0 bottom (me, or seat 0 for a spectator), 1 right, 2 top, 3 left */
  position: 0 | 1 | 2 | 3
}

const TURN_SECONDS = 30
/** from here the ring changes colour */
const HURRY_SECONDS = 8

export function PlayerSeat({ seat, position }: Props) {
  const info = useGameStore((s) => s.snap?.seats.find((x) => x.seat === seat))
  const count = useGameStore((s) => s.snap?.counts[seat] ?? 0)
  const team = useGameStore((s) => sideOf(seat, s.snap?.players ?? 4))
  const mine = useGameStore((s) => s.snap?.mySeat === seat)
  const playing = useGameStore((s) => s.snap?.status === 'playing')
  const isTurn = useViewStore((s) => playing && s.displayTurn === seat)
  const away = useGameStore((s) => s.snap?.away.includes(seat) ?? false)
  const roomId = useGameStore((s) => s.snap?.room.id)
  const iHost = useGameStore((s) => !!s.snap && s.snap.seats.some((x) => x.seat === s.snap!.mySeat && x.userId === s.snap!.room.hostId))
  // the shown turn trails the real one while passes play out; the clock belongs to the real one
  const onClock = useGameStore((s) => s.snap?.turn === seat) && isTurn && !away
  const seconds = useSecondsLeft(onClock, TURN_SECONDS)
  const [removing, setRemoving] = useState(false)
  const passNonce = useViewStore((s) => s.passNonce[seat] ?? 0)
  const floats = useViewStore(useShallow((s) => s.floats.filter((f) => f.seat === seat)))
  const name = info?.username ?? '—'
  const hurry = seconds !== null && seconds <= HURRY_SECONDS

  return (
    <div className={styles.seat} data-pos={position} data-turn={isTurn || undefined} data-hurry={hurry || undefined} data-away={away || undefined}>
      <div className={styles.who}>
        <span className={styles.avatarWrap} data-seat-anchor={seat}>
          <svg className={styles.clock} viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="47" />
            {/* one second ahead, so the line reaches the end exactly at zero */}
            {isTurn && !away && <circle className={styles.left} cx="50" cy="50" r="47" pathLength={1}
              style={{ strokeDashoffset: seconds === null ? 0 : 1 - Math.max(0, seconds - 1) / TURN_SECONDS }} />}
          </svg>
          <Avatar name={name} ring={`var(--team-${team})`} size={position === 0 ? 40 : 46} active={isTurn} src={avatarUrl(info?.userId, info?.avatarVersion)} />
          {iHost && away && !mine && !info?.gone && (
            <button type="button" className={styles.remove} onClick={() => setRemoving(true)} aria-label={`Quitar a ${name} de la mesa`}>
              <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
            </button>
          )}
        </span>
        <span className={styles.meta}>
          <span className={styles.name}>{name}</span>
          <span className={styles.status}>
            {away ? (mine ? 'En automático' : 'Ausente') : !isTurn ? `${count} ${count === 1 ? 'ficha' : 'fichas'}` : <>
              <span className={styles.verb}>{mine ? 'Te toca' : 'Pensando'}</span>
              {seconds !== null && <span className={styles.seconds}>{seconds} s</span>}
            </>}
          </span>
          {mine && <span className="visually-hidden" role="status">{hurry ? `Te quedan ${HURRY_SECONDS} segundos` : ''}</span>}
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
      {removing && info && roomId && (
        <RemovePlayerDialog roomId={roomId} player={{ id: info.userId, name }} inMatch onClose={() => setRemoving(false)} onDone={refreshTable} />
      )}
    </div>
  )
}
