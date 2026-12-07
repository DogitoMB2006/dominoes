import { memo } from 'react'
import { Button } from '@/shared/ui/Button'
import { playersOf } from '@/features/game/engine/rules'
import type { LobbyRoom } from './lobbyService'
import styles from './LobbyPage.module.css'

export const RoomRow = memo(function RoomRow({ room, index, joining, onJoin }: { room: LobbyRoom; index: number; joining: boolean; onJoin: () => void }) {
  const capacity = playersOf(room.mode)
  const seated = room.room_seats[0]?.count ?? 0
  return (
    <li className={styles.row} style={{ '--i': Math.min(index, 8) } as React.CSSProperties}>
      <SeatsGlyph capacity={capacity} seated={seated} />
      <div className={styles.rowMain}>
        <p className={styles.rowTitle}>
          {room.mode === '2v2' ? 'Parejas' : room.mode === '1v1v1' ? 'Tres jugadores' : 'Mano a mano'}
          <span className={styles.rowHost}> · mesa de {room.host?.username ?? '—'}</span>
        </p>
        <p className={styles.rowMeta}>
          A {room.rules.target} · tranca por {room.rules.tranca === 'team' ? 'pareja' : 'mano'}
          {room.rules.capicua > 0 && ` · capicúa +${room.rules.capicua}`}
          {room.rules.paseCorrido > 0 && ` · pase corrido +${room.rules.paseCorrido}`}
        </p>
      </div>
      <span className={styles.rowSeats}>{seated}/{capacity}</span>
      <Button variant="quiet" onClick={onJoin} loading={joining} disabled={seated >= capacity}>Sentarme</Button>
    </li>
  )
})

/** Tiny table with occupied chairs: reads faster than "3/4". */
function SeatsGlyph({ capacity, seated }: { capacity: number; seated: number }) {
  const spots = capacity === 2 ? [[20, 6], [20, 34]] : capacity === 3 ? [[20, 34], [34, 20], [6, 20]] : [[20, 6], [34, 20], [20, 34], [6, 20]]
  return (
    <svg className={styles.glyph} viewBox="0 0 40 40" aria-hidden>
      <rect x="11" y="11" width="18" height="18" rx="5" fill="var(--felt)" />
      {spots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="4" fill={i < seated ? 'var(--brass)' : 'none'} stroke={i < seated ? 'none' : 'var(--ink-500)'} strokeWidth="1.5" />
      ))}
    </svg>
  )
}
