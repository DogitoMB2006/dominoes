import { Avatar } from '@/shared/ui/Avatar'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { useSessionStore } from '@/features/auth/sessionStore'
import type { RoomMode } from '@/features/game/engine/types'
import { sideOf, playersOf } from '@/features/game/engine/rules'
import type { RoomSeat } from './roomService'
import styles from './RoomPage.module.css'

interface Props {
  seat: number
  mode: RoomMode
  occupant: RoomSeat | undefined
  isMe: boolean
  isHost: boolean
  canTake: boolean
  busy: boolean
  onTake: () => void
}

// Fixed compass for the lobby view: 0 south, 1 east, 2 north, 3 west (1v1 uses south/north, 1v1v1 south/east/west).
const POS = { '2v2': ['s', 'e', 'n', 'w'], '1v1': ['s', 'n'], '1v1v1': ['s', 'e', 'w'] } as const

export function SeatSpot({ seat, mode, occupant, isMe, isHost, canTake, busy, onTake }: Props) {
  const myProfile = useSessionStore((s) => isMe ? s.profile : null)
  const pos = POS[mode][seat]
  const team = sideOf(seat, playersOf(mode))
  const ring = `var(--team-${team})`
  if (!occupant) {
    return (
      <button type="button" className={styles.seat} data-pos={pos} data-empty disabled={!canTake || busy} onClick={onTake} style={{ '--ring': ring } as React.CSSProperties}>
        <span className={styles.emptyRing} aria-hidden><svg viewBox="0 0 20 20" width="18" height="18"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></span>
        <span className={styles.seatName}>{canTake ? 'Sentarme aquí' : 'Libre'}</span>
      </button>
    )
  }
  const name = myProfile?.username ?? occupant.profile?.username ?? 'Jugador'
  return (
    <div className={styles.seat} data-pos={pos}>
      {/* keyed so the pop replays whenever someone new sits down */}
      <span className={styles.pop} key={occupant.user_id}>
        <Avatar name={name} ring={ring} size={56} src={avatarUrl(occupant.user_id, myProfile?.avatar_version ?? occupant.profile?.avatar_version)} />
        {occupant.ready && !isHost && <span className={styles.readyBadge} aria-hidden><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
      </span>
      <span className={styles.seatName}>
        {name}
        {isMe && <span className={styles.you}> (tú)</span>}
      </span>
      <span className={styles.seatState}>{isHost ? 'Anfitrión' : occupant.ready ? 'Listo' : 'Esperando'}</span>
    </div>
  )
}
