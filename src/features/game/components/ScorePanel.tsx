import { useGameStore } from '../stores/gameStore'
import { useCountUp } from '../hooks/useCountUp'
import styles from './ScorePanel.module.css'

function teamLabel(team: 0 | 1, myTeam: number, players: number, names: string[]) {
  if (players === 2) return names[team] ?? '—'
  return team === myTeam ? 'Nosotros' : 'Ellos'
}

export function ScorePanel() {
  const scores = useGameStore((s) => s.snap?.scores)
  const target = useGameStore((s) => s.snap?.rules.target ?? 200)
  const players = useGameStore((s) => s.snap?.players ?? 4)
  const mySeat = useGameStore((s) => s.snap?.mySeat ?? 0)
  const seats = useGameStore((s) => s.snap?.seats)
  if (!scores) return null
  const names = (seats ?? []).map((s) => s.username)
  const myTeam = players === 2 ? mySeat : mySeat % 2

  return (
    <div className={styles.panel} aria-label="Marcador">
      <TeamScore team={0} label={teamLabel(0, myTeam, players, names)} value={scores[0]} target={target} mine={myTeam === 0} />
      <span className={styles.target}>a {target}</span>
      <TeamScore team={1} label={teamLabel(1, myTeam, players, names)} value={scores[1]} target={target} mine={myTeam === 1} />
    </div>
  )
}

function TeamScore({ team, label, value, target, mine }: { team: 0 | 1; label: string; value: number; target: number; mine: boolean }) {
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
