import { useEffect, useRef, useState } from 'react'
import { motionReduced } from '@/shared/prefs/prefsStore'
import { Avatar } from '@/shared/ui/Avatar'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { useGameStore } from '../stores/gameStore'
import { useCountUp } from '../hooks/useCountUp'
import { sideOf } from '../engine/rules'
import type { SeatInfo } from '../engine/types'
import styles from './ScorePanel.module.css'

function teamLabel(team: number, myTeam: number | null, players: number, members: SeatInfo[]) {
  if (players !== 4) return members[0]?.username ?? 'Jugador'
  if (myTeam === null) return team === 0 ? 'Pareja A' : 'Pareja B'
  return team === myTeam ? 'Nosotros' : 'Ellos'
}

export function ScorePanel() {
  const scores = useGameStore((s) => s.snap?.scores)
  const target = useGameStore((s) => s.snap?.rules.target ?? 200)
  const players = useGameStore((s) => s.snap?.players ?? 4)
  const mySeat = useGameStore((s) => s.snap?.mySeat ?? null)
  const seats = useGameStore((s) => s.snap?.seats)
  if (!scores) return null
  const myTeam = mySeat === null ? null : sideOf(mySeat, players)

  return (
    <div className={styles.panel} role="group" aria-label="Marcador" data-sides={scores.length}>
      <div className={styles.goal}>
        <span className={styles.goalLabel}>Meta</span>
        <span className={styles.goalValue}>{target}</span>
      </div>
      {scores.map((value, team) => {
        const members = seats?.filter((s) => sideOf(s.seat, players) === team) ?? []
        return <TeamScore key={team} team={team} label={teamLabel(team, myTeam, players, members)} members={members} value={value} target={target} mine={myTeam === team} />
      })}
    </div>
  )
}

function TeamScore({ team, label, members, value, target, mine }: {
  team: number; label: string; members: SeatInfo[]; value: number; target: number; mine: boolean
}) {
  const shown = useCountUp(value, 800)
  const previous = useRef(value)
  const digits = useRef<HTMLSpanElement>(null)
  const [gain, setGain] = useState<{ points: number; at: number } | null>(null)

  useEffect(() => {
    const points = value - previous.current
    previous.current = value
    if (points <= 0 || motionReduced()) return
    setGain({ points, at: performance.now() })
    const pop = digits.current?.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.18)', offset: 0.3 },
      { transform: 'scale(1)' },
    ], { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
    const clear = setTimeout(() => setGain(null), 1400)
    return () => { pop?.cancel(); clearTimeout(clear) }
  }, [value])

  const names = members.map((m) => m.username).join(' y ')
  return (
    <div className={styles.side} data-team={team} data-mine={mine || undefined} data-pair={members.length > 1 || undefined} style={{ '--p': Math.min(1, value / target) } as React.CSSProperties}>
      {/* the ring around each photo fills toward the goal */}
      <span className={styles.faces}>
        {members.map((m) => (
          <span key={m.seat} className={styles.ring}>
            <Avatar name={m.username} ring="var(--tile-edge)" size={40} src={avatarUrl(m.userId, m.avatarVersion)} />
          </span>
        ))}
      </span>
      <span className={styles.label} title={names}>{label}</span>
      <span className={styles.score}>
        <span ref={digits} className={styles.digits} aria-hidden>{shown}</span>
        {gain && <span key={gain.at} className={styles.gain} aria-hidden>+{gain.points}</span>}
      </span>
      <span className="visually-hidden" aria-live="polite" aria-atomic="true">{label}: {value} puntos</span>
    </div>
  )
}
