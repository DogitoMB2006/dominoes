import { memo, useId } from 'react'
import { Button } from '@/shared/ui/Button'
import { IconCrown, IconPlayCircle } from '@/shared/ui/icons'
import { playersOf } from '@/features/game/engine/rules'
import type { LobbyRoom } from './lobbyService'
import { Domino } from './DominoArt'
import styles from './RoomRow.module.css'

const MODE_LABEL = { '1v1': '1 vs 1', '2v2': '2 vs 2', '1v1v1': '3 jugadores' } as const

export const RoomRow = memo(function RoomRow({ room, index, joining, onJoin }: { room: LobbyRoom; index: number; joining: boolean; onJoin: () => void }) {
  const capacity = playersOf(room.mode)
  const seated = room.room_seats[0]?.count ?? 0
  const watch = seated >= capacity || room.status === 'playing'
  const { rules } = room
  const bonuses = rules.capicua > 0 || rules.paseCorrido > 0
  const detail = [
    `Tranca por ${rules.tranca === 'team' ? 'pareja' : 'mano'}`,
    rules.capicua > 0 && `capicúa +${rules.capicua}`,
    rules.paseCorrido > 0 && `pase corrido +${rules.paseCorrido}`,
    `mesa de ${room.host?.username ?? '—'}`,
  ].filter(Boolean).join(' · ')

  return (
    <li className={styles.card} style={{ '--i': Math.min(index, 8) } as React.CSSProperties}>
      <TileArt seated={seated} capacity={capacity} />
      <div className={styles.main}>
        <p className={styles.title}>Mesa de {MODE_LABEL[room.mode]}</p>
        <p className={styles.meta} title={detail}>
          <IconCrown size={16} />
          <span>Partida a {rules.target} puntos</span>
          <span className={styles.dot} aria-hidden>•</span>
          <span>{bonuses ? 'Con bonos' : 'Sin bonos'}</span>
        </p>
        <p className={styles.host}>{detail}</p>
      </div>
      <div className={styles.seats} aria-label={`${seated} de ${capacity} jugadores`}>
        <span className={styles.people} aria-hidden>
          {Array.from({ length: capacity }, (_, i) => <Person key={i} on={i < seated} />)}
        </span>
        <span className={styles.count} aria-hidden>{seated} / {capacity}</span>
      </div>
      <Button onClick={onJoin} loading={joining} variant={watch ? 'quiet' : 'primary'} className={styles.join}>
        {!watch && <IconPlayCircle size={20} />}{watch ? 'Espectear' : 'Unirse'}
      </Button>
    </li>
  )
})

/** Seated pips on top, seats on the bottom: the tile reads as the table's head count. */
function TileArt({ seated, capacity }: { seated: number; capacity: number }) {
  const sheen = useId()
  return (
    <div className={styles.art} aria-hidden>
      <svg viewBox="-14 -8 72 102" width="44" height="62">
        <defs>
          <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform="rotate(18 22 43)"><Domino top={seated} bottom={capacity} sheen={sheen} /></g>
      </svg>
    </div>
  )
}

function Person({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="22" height="22" data-on={on || undefined}>
      <circle cx="10" cy="6.5" r="3.6" />
      <path d="M3 18c.6-4 3.4-6.2 7-6.2s6.4 2.2 7 6.2z" />
    </svg>
  )
}
