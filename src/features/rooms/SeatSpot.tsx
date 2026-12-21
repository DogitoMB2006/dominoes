import { Avatar } from '@/shared/ui/Avatar'
import { IconCrown } from '@/shared/ui/icons'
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
  /** only for the host, on somebody else */
  onRemove?: () => void
}

// Fixed compass for the lobby view: 0 south, 1 east, 2 north, 3 west (1v1 uses south/north, 1v1v1 south/east/west).
const POS = { '2v2': ['s', 'e', 'n', 'w'], '1v1': ['s', 'n'], '1v1v1': ['s', 'e', 'w'] } as const

export function SeatSpot({ seat, mode, occupant, isMe, isHost, canTake, busy, onTake, onRemove }: Props) {
  const myProfile = useSessionStore((s) => isMe ? s.profile : null)
  const pos = POS[mode][seat]
  const team = sideOf(seat, playersOf(mode))
  const ring = `var(--team-${team})`
  if (!occupant) {
    return (
      <button type="button" className={styles.seat} data-pos={pos} data-empty aria-label={canTake ? 'Sentarme' : 'Asiento libre'} disabled={!canTake || busy} onClick={onTake} style={{ '--ring': ring } as React.CSSProperties}>
        <span className={styles.emptyRing} aria-hidden><svg viewBox="0 0 20 20" width="22" height="22"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></span>
      </button>
    )
  }
  const name = myProfile?.username ?? occupant.profile?.username ?? 'Jugador'
  const state = isHost ? 'Anfitrión' : occupant.ready ? 'Listo' : 'Esperando'
  return (
    // keyed so the landing replays whenever someone new sits down
    <div className={styles.seat} key={occupant.user_id} data-pos={pos} style={{ '--ring': ring, '--i': seat } as React.CSSProperties}>
      <span className={styles.ripple} aria-hidden />
      <span className={styles.chip}>
        <Avatar name={name} ring={ring} size={56} src={avatarUrl(occupant.user_id, myProfile?.avatar_version ?? occupant.profile?.avatar_version)} />
        {onRemove && (
          <button type="button" className={styles.remove} onClick={onRemove} aria-label={`Quitar a ${name} de la mesa`}>
            <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        )}
      </span>
      {/* a domino: the name on one half, the state on the other, blank until the player is ready */}
      <span className={styles.plate}>
        <span className={styles.seatName} aria-label={isMe ? `${name}, tú` : undefined}>{name}</span>
        <span className={styles.half} role="img" aria-label={state} title={state}>
          {isHost ? <IconCrown size={16} /> : occupant.ready && (
            <svg className={styles.check} viewBox="0 0 16 16" width="16" height="16"><path pathLength={1} d="M3 8.5l3.3 3.3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          )}
        </span>
      </span>
    </div>
  )
}
