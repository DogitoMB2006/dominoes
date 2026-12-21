import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Splash } from '@/app/Splash'
import { PrefsMenu } from '@/app/PrefsMenu'
import { Button } from '@/shared/ui/Button'
import { ExitDialog } from '@/shared/ui/ExitDialog'
import { tableThemeSync, tableThemeVars } from '@/features/cosmetics/registry'
import { visualPosition } from './engine/rules'
import { useGameStore } from './stores/gameStore'
import { useViewStore } from './stores/viewStore'
import { forfeitMatch, startSession, stopWatching, takeControl } from './services/gameSession'
import { Board } from './board/Board'
import { Hand } from './tiles/Hand'
import { PlayerSeat } from './components/PlayerSeat'
import { ScorePanel } from './components/ScorePanel'
import { HandSummary } from './components/HandSummary'
import { FeltSurface } from './components/FeltSurface'
import { TableHint } from './components/TableHint'
import styles from './GamePage.module.css'

export function GamePage() {
  const { gameId = '' } = useParams()
  useEffect(() => startSession(gameId), [gameId])
  return <GamePageBody />
}

/** The table itself; reads only the stores, so it renders the same for any transport. */
export function GamePageBody() {
  const gameId = useGameStore((s) => s.snap?.id)
  const unavailable = useGameStore((s) => s.unavailable)
  const status = useGameStore((s) => s.snap?.status)
  const players = useGameStore((s) => s.snap?.players ?? 4)
  const watching = useGameStore((s) => s.snap?.mySeat === null)
  // a spectator looks at the table from seat 0
  const mySeat = useGameStore((s) => s.snap?.mySeat ?? 0)
  const roomId = useGameStore((s) => s.snap?.room.id)
  const roomCode = useGameStore((s) => s.snap?.room.code)
  const themeId = useGameStore((s) => s.snap?.room.themeId)
  const choosing = useViewStore((s) => s.endChoice !== null)
  const away = useGameStore((s) => !!s.snap && s.snap.status === 'playing' && s.snap.mySeat !== null && s.snap.away.includes(s.snap.mySeat))
  const themeStyle = useMemo(() => tableThemeVars(tableThemeSync(themeId)), [themeId])
  const navigate = useNavigate()
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [leaving, setLeaving] = useState(false)

  if (unavailable) return (
    <main className={styles.unavailable}>
      <h1>Esta partida ya no está disponible</h1>
      <Button onClick={() => navigate('/', { replace: true })}>Volver al inicio</Button>
    </main>
  )
  if (!gameId) return <Splash />

  const others = Array.from({ length: players }, (_, seat) => seat).filter((s) => s !== mySeat)
  const inMatch = status === 'playing' || status === 'hand_over'
  const canForfeit = inMatch && !watching
  const backIcon = <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>

  async function abandon() {
    if (!gameId) return
    setLeaving(true)
    if (await forfeitMatch(gameId)) navigate('/', { replace: true, viewTransition: true })
    setConfirmLeave(false)
    setLeaving(false)
  }

  async function leaveStands() {
    if (!roomId) return
    setLeaving(true)
    if (await stopWatching(roomId)) navigate('/', { replace: true, viewTransition: true })
    setLeaving(false)
  }

  return (
    <div className={styles.page} style={themeStyle} data-players={players}>
      <header className={styles.top}>
        {canForfeit ? (
          <button type="button" className={styles.back} onClick={() => setConfirmLeave(true)} aria-label="Abandonar partida" title="Abandonar partida">
            {backIcon}<span className={styles.code}>{roomCode}</span>
          </button>
        ) : inMatch ? (
          <button type="button" className={styles.back} disabled={leaving} onClick={() => void leaveStands()} aria-label="Dejar de espectear" title="Dejar de espectear">
            {backIcon}<span className={styles.code}>{roomCode}</span>
          </button>
        ) : (
          <Link to={roomId ? `/sala/${roomId}` : '/'} className={styles.back} aria-label="Volver a la sala" viewTransition>
            {backIcon}<span className={styles.code}>{roomCode}</span>
          </Link>
        )}
        <ScorePanel />
        <PrefsMenu />
      </header>

      <main className={styles.table}>
        {others.map((seat) => {
          const pos = visualPosition(seat, mySeat, players)
          return (
            <div key={seat} className={styles.seatSlot} data-pos={pos}>
              <PlayerSeat seat={seat} position={pos} />
            </div>
          )
        })}
        <div className={styles.felt}>
          <FeltSurface mySeat={mySeat} players={players} />
          <Board />
          <TableHint />
        </div>
        <HandSummary />
      </main>

      <footer className={styles.bottom}>
        <div className={styles.mySeat}>
          <PlayerSeat seat={mySeat} position={0} />
        </div>
        <p className={styles.choose} data-show={choosing || watching || away || undefined} data-away={away || undefined} aria-live="polite">
          {away ? <Button onClick={() => void takeControl()}>Volver a jugar</Button> : watching ? 'Estás de espectador' : choosing ? 'Elige en qué punta va: toca uno de los círculos' : ''}
        </p>
        {watching ? <span /> : <Hand />}
      </footer>
      {canForfeit && (
        <ExitDialog
          open={confirmLeave}
          title="¿Abandonar la partida?"
          message={players === 2
            ? 'Tu rival ganará la partida y volverás al inicio.'
            : players === 3
              ? 'Ganará el rival con más puntos y volverás al inicio.'
              : 'La pareja rival ganará la partida y volverás al inicio.'}
          cancel="Seguir jugando"
          confirm="Abandonar"
          busy={leaving}
          onClose={() => setConfirmLeave(false)}
          onConfirm={() => void abandon()}
        />
      )}
    </div>
  )
}
