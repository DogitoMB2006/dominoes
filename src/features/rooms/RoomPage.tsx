import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { AppHeader } from '@/app/AppHeader'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { toast } from '@/shared/ui/toast'
import { errorMessage } from '@/shared/supabase/errors'
import { useUserId } from '@/features/auth/sessionStore'
import { lobbyService } from '@/features/lobby/lobbyService'
import { roomService, type Room, type RoomSeat } from './roomService'
import { SeatSpot } from './SeatSpot'
import { playersOf } from '@/features/game/engine/rules'
import styles from './RoomPage.module.css'

export function RoomPage() {
  const { roomId = '' } = useParams()
  const userId = useUserId()
  const navigate = useNavigate()
  const [room, setRoom] = useState<Room | null | undefined>(undefined)
  const [seats, setSeats] = useState<RoomSeat[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirmDisband, setConfirmDisband] = useState(false)
  const me = seats.find((s) => s.user_id === userId)
  const isSeated = room?.id === roomId && !!me

  const load = useCallback(async () => {
    try {
      const data = await roomService.load(roomId)
      setRoom(data.room)
      setSeats(data.seats)
      const seated = data.seats.some((s) => s.user_id === userId)
      if (data.room?.status === 'playing' && data.room.current_game_id && seated) {
        navigate(`/partida/${data.room.current_game_id}`, { replace: true })
      }
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }, [roomId, userId, navigate])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!isSeated) return
    return roomService.subscribe(
      roomId,
      (e) => {
        if (e.type === 'started') navigate(`/partida/${e.gameId}`, { viewTransition: true })
        else if (e.type === 'closed') navigate('/', { replace: true, viewTransition: true })
        else void load()
      },
      () => void load(),
    )
  }, [isSeated, roomId, load, navigate])

  async function act(key: string, fn: () => Promise<unknown>) {
    setBusy(key)
    try {
      await fn()
      await load()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setBusy(null)
    }
  }

  if (room === undefined) return <div className={styles.shell}><AppHeader /></div>
  if (room === null) {
    return (
      <div className={styles.shell}>
        <AppHeader />
        <main className={styles.gone}>
          <h1 className={styles.title}>Esta mesa ya se cerró</h1>
          <Button onClick={() => navigate('/')}>Volver al lobby</Button>
        </main>
      </div>
    )
  }

  const capacity = playersOf(room.mode)
  const isHost = room.host_id === userId
  const full = seats.length === capacity
  const othersReady = seats.every((s) => s.ready || s.user_id === room.host_id)
  const canStart = isHost && full && othersReady && room.status !== 'playing'
  const waitingOn = !full ? `Faltan ${capacity - seats.length}` : !othersReady ? 'Esperando a que todos estén listos' : null

  async function copyCode() {
    await navigator.clipboard.writeText(room!.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className={styles.shell}>
      <AppHeader>
        <button type="button" className={styles.codeChip} onClick={() => void copyCode()} aria-label={`Copiar código ${room.code}`}>
          <span className={styles.codeLabel} aria-live="polite">{copied ? 'Copiado' : 'Código'}</span>
          <span className={styles.code}>{room.code}</span>
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden><rect x="6.5" y="6.5" width="9" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M4.5 12.5v-7a1 1 0 0 1 1-1h7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        </button>
      </AppHeader>

      <main className={styles.main}>
        <section className={styles.stage} aria-label="Asientos">
          <div className={styles.table} data-mode={room.mode}>
            {room.mode === '2v2' && (
              <>
                <span className={styles.teamTag} data-team="0">Pareja A</span>
                <span className={styles.teamTag} data-team="1">Pareja B</span>
              </>
            )}
            {Array.from({ length: capacity }, (_, seat) => {
              const occupant = seats.find((s) => s.seat === seat)
              return (
                <SeatSpot
                  key={seat}
                  seat={seat}
                  mode={room.mode}
                  occupant={occupant}
                  isMe={occupant?.user_id === userId}
                  isHost={occupant?.user_id === room.host_id}
                  canTake={!!me && !occupant && room.status !== 'playing'}
                  busy={busy === `seat-${seat}`}
                  onTake={() => void act(`seat-${seat}`, () => roomService.takeSeat(room.id, seat))}
                />
              )
            })}
          </div>
          {room.mode === '2v2' && <p className={styles.hint}>Toca un asiento libre para cambiarte de pareja. Los compañeros se sientan de frente.</p>}
        </section>

        <aside className={styles.side}>
          <h1 className={styles.title}>{room.mode === '2v2' ? 'Mesa por parejas' : room.mode === '1v1v1' ? 'Mesa de tres' : 'Mano a mano'}</h1>
          <dl className={styles.rules}>
            <div><dt>Partida a</dt><dd>{room.rules.target} puntos</dd></div>
            <div><dt>Tranca</dt><dd>Gana la menor {room.rules.tranca === 'team' ? 'pareja' : 'mano'}</dd></div>
            <div><dt>Capicúa</dt><dd>{room.rules.capicua ? `+${room.rules.capicua}` : 'No cuenta'}</dd></div>
            <div><dt>Pase corrido</dt><dd>{room.rules.paseCorrido ? `+${room.rules.paseCorrido}` : 'No cuenta'}</dd></div>
            <div><dt>Acceso</dt><dd>{room.visibility === 'public' ? 'Abierta en el lobby' : 'Solo con código'}</dd></div>
          </dl>

          <div className={styles.cta}>
            {!me ? (
              <Button size="lg" loading={busy === 'join'} onClick={() => void act('join', () => lobbyService.joinRoom(room.code))}>Sentarme en esta mesa</Button>
            ) : isHost ? (
              <Button size="lg" disabled={!canStart} loading={busy === 'start'} onClick={() => void act('start', () => roomService.start(room.id))}>
                {room.status === 'finished' ? 'Revancha' : 'Empezar partida'}
              </Button>
            ) : (
              <Button size="lg" variant={me.ready ? 'quiet' : 'primary'} loading={busy === 'ready'} onClick={() => void act('ready', () => roomService.setReady(room.id, !me.ready))}>
                {me.ready ? 'Ya no estoy listo' : 'Estoy listo'}
              </Button>
            )}
            {waitingOn && <p className={styles.waiting} aria-live="polite">{waitingOn}</p>}
            {isHost && !waitingOn && <p className={styles.waiting}>Todo listo. Reparte cuando quieras.</p>}
            {me && (
              <Button variant="ghost" loading={busy === 'leave'} onClick={() => void act('leave', async () => { await roomService.leave(room.id); navigate('/', { viewTransition: true }) })}>
                Salir de la mesa
              </Button>
            )}
            {isHost && room.status !== 'playing' && (
              <Button variant="ghost" className={styles.danger} onClick={() => setConfirmDisband(true)}>
                Cerrar mesa
              </Button>
            )}
          </div>
        </aside>
      </main>
      <Dialog open={confirmDisband} onClose={() => setConfirmDisband(false)} title="¿Cerrar la mesa?" dismissible={busy !== 'disband'}>
        <p className={styles.confirmText}>Todos saldrán de la mesa y el código dejará de funcionar.</p>
        <div className={styles.confirmActions}>
          <Button variant="quiet" onClick={() => setConfirmDisband(false)} disabled={busy === 'disband'}>Cancelar</Button>
          <Button className={styles.dangerFill} loading={busy === 'disband'} onClick={() => void act('disband', async () => {
            await roomService.disband(room.id)
            navigate('/', { replace: true, viewTransition: true })
          })}>Cerrar mesa</Button>
        </div>
      </Dialog>
    </div>
  )
}
