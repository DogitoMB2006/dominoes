import { useGameStore } from '../stores/gameStore'
import { useCountUp } from '../hooks/useCountUp'
import { sideOf } from '../engine/rules'
import styles from './ScorePanel.module.css'

function teamLabel(team: number, myTeam: number | null, players: number, names: string[]) {
  if (players !== 4) return names[team] ?? '—'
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
  const names = (seats ?? []).map((s) => s.username)
  const myTeam = mySeat === null ? null : sideOf(mySeat, players)
  const side = (team: number) => (
    <TeamScore key={team} team={team} label={teamLabel(team, myTeam, players, names)} value={scores[team] ?? 0} target={target} mine={myTeam === team} />
  )

  return (
    <div className={styles.panel} aria-label="Marcador" data-sides={scores.length}>
      {side(0)}
      <span className={styles.target}>a {target}</span>
      {scores.slice(1).map((_, i) => side(i + 1))}
    </div>
  )
}

function TeamScore({ team, label, value, target, mine }: { team: number; label: string; value: number; target: number; mine: boolean }) {
  const shown = useCountUp(value)
  return (
    <div className={styles.team} data-team={team} data-mine={mine || undefined}>
      <span className={styles.label}>{label}</span>
      <span className={styles.score} aria-live="polite">{shown}</span>
      <span className={styles.bar} aria-hidden>
        <span className={styles.fill} style={{ transform: `scaleX(${Math.min(1, value / target)})` }} />
      </span>
    </div>
  )
}
