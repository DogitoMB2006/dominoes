import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Capacitor } from '@capacitor/core'
import { AppHeader } from '@/app/AppHeader'
import { Button } from '@/shared/ui/Button'
import { ExitDialog } from '@/shared/ui/ExitDialog'
import { toast } from '@/shared/ui/toast'
import { errorMessage } from '@/shared/supabase/errors'
import { motionReduced } from '@/shared/prefs/prefsStore'
import { useUserId } from '@/features/auth/sessionStore'
import { CreateRoomDialog } from '@/features/lobby/CreateRoomDialog'
import { lobbyService } from '@/features/lobby/lobbyService'
import { IconDie, IconDuel, IconGlobe, IconKey, IconLink, IconLogout, IconPairs, IconPlayTri, IconRun, IconScale, IconSliders, IconTrash, IconTrio, IconTrophy } from '@/shared/ui/icons'
import { roomService, type Room, type RoomSeat, type Spectator } from './roomService'
import { SeatSpot } from './SeatSpot'
import { RemovePlayerDialog } from './RemovePlayerDialog'
import { playersOf } from '@/features/game/engine/rules'
import salon from './salon.webp'
import styles from './RoomPage.module.css'

const MODE = {
  '2v2': { title: 'Mesa por parejas', detail: '2 vs 2', Icon: IconPairs },
  '1v1v1': { title: 'Mesa de tres', detail: 'Cada uno por su cuenta', Icon: IconTrio },
  '1v1': { title: 'Mano a mano', detail: '1 vs 1', Icon: IconDuel },
} as const

/** matches the table-lift animation */
const LIFT_MS = 1150
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
const nativeApp = Capacitor.isNativePlatform()
const publicAppUrl = import.meta.env.VITE_PUBLIC_APP_URL

export function RoomPage() {
  const { roomId = '' } = useParams()
  const userId = useUserId()
  const navigate = useNavigate()
  const [room, setRoom] = useState<Room | null | undefined>(undefined)
  const [seats, setSeats] = useState<RoomSeat[]>([])
  const [spectators, setSpectators] = useState<Spectator[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState<'code' | 'link' | null>(null)
  const [lit, setLit] = useState(false)
  const [confirmDisband, setConfirmDisband] = useState(false)
  // `n` remounts the dialog on each opening, so it starts from the room as it is now
  const [edit, setEdit] = useState({ open: false, n: 0 })
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null)
  const [lifting, setLifting] = useState(false)
  // the server broadcast and our own reload can both announce the same start
  const starting = useRef(false)
  const mounted = useRef(false)
  // false until this room was seen without a match running: arriving mid-match goes straight to the table
  const waited = useRef(false)
  const me = seats.find((s) => s.user_id === userId)
  const watching = spectators.some((s) => s.user_id === userId)
  const isInside = room?.id === roomId && (!!me || watching)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  /** Everyone at the table sees it rise out of the room and become the game board. */
  const enterMatch = useCallback(async (gameId: string) => {
    if (starting.current) return
    starting.current = true
    const lift = !motionReduced()
    setLifting(lift)
    const ready = Promise.all([
      import('@/features/game/GamePage'),
      import('@/features/game/services/gameSession').then((m) => m.warmSession(gameId)),
    ]).catch(() => {})
    // a slow network holds the table in the air a little longer, never forever
    await Promise.all([lift && wait(LIFT_MS), Promise.race([ready, wait(3000)])])
    if (!mounted.current) return
    if (lift) {
      document.documentElement.setAttribute('data-lift', '')
      setTimeout(() => document.documentElement.removeAttribute('data-lift'), 2000)
    }
    navigate(`/partida/${gameId}`, { viewTransition: true })
  }, [navigate])

  const load = useCallback(async () => {
    try {
      const data = await roomService.load(roomId)
      setRoom(data.room)
      setSeats(data.seats)
      setSpectators(data.spectators)
      const inside = [...data.seats, ...data.spectators].some((s) => s.user_id === userId)
      if (data.room?.status === 'playing' && data.room.current_game_id && inside) {
        if (waited.current) void enterMatch(data.room.current_game_id)
        else navigate(`/partida/${data.room.current_game_id}`, { replace: true })
      } else if (data.room) waited.current = true
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }, [roomId, userId, navigate, enterMatch])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!isInside) return
    return roomService.subscribe(
      roomId,
      (e) => {
        if (e.type === 'started') void enterMatch(e.gameId)
        else if (e.type === 'closed') navigate('/', { replace: true, viewTransition: true })
        else if (e.type === 'removed' && e.userId === userId) {
          toast('El anfitrión te sacó de la mesa.')
          navigate('/', { replace: true, viewTransition: true })
        } else void load()
      },
      () => void load(),
    )
  }, [isInside, roomId, userId, load, navigate, enterMatch])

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
  const canSit = !full && room.status === 'waiting'
  const othersReady = seats.every((s) => s.ready || s.user_id === room.host_id)
  const canStart = isHost && full && othersReady && room.status !== 'playing'
  const waitingOn = !full ? `Faltan ${capacity - seats.length}` : !othersReady ? 'Esperando a que todos estén listos' : null

  const status = waitingOn ?? (isHost ? 'Todo listo. Reparte cuando quieras.' : null)
  // the ivory button is always the next useful step: fill the table first, then play
  const inviteNext = !!me && !full && (isHost || me.ready)

  const { title, detail, Icon } = MODE[room.mode]

  async function copy(what: 'code' | 'link', text: string) {
    await navigator.clipboard.writeText(text)
    setCopied(what)
    setTimeout(() => setCopied(null), 1500)
  }

  async function invite() {
    const code = room!.code
    const text = `Únete a mi mesa ${code}`
    if (nativeApp) {
      const { Share } = await import('@capacitor/share')
      const url = publicAppUrl ? new URL(`/?mesa=${code}`, publicAppUrl).href : undefined
      await Share.share({ title: 'Capicúa', text, url }).catch(() => {})
      return
    }
    const url = `${location.origin}/?mesa=${code}`
    if (!navigator.share || !matchMedia('(pointer: coarse)').matches) return copy('link', url)
    // closing the share sheet rejects; nothing to report
    await navigator.share({ title: 'Capicúa', text, url }).catch(() => {})
  }

  return (
    <div className={styles.shell} data-lifting={lifting || undefined} inert={lifting}>
      <AppHeader />

      <main className={styles.main}>
        <section className={styles.scene} aria-label="Asientos" data-lit={lit || undefined}>
          <img className={styles.salon} src={salon} alt="" width={1672} height={941} fetchPriority="high"
            ref={(img) => { if (img?.complete) setLit(true) }} onLoad={() => setLit(true)} />
          {lifting && (<>
            <span className={styles.tableShadow} aria-hidden />
            <span className={styles.tabletop} style={{ backgroundImage: `url(${salon})` }} aria-hidden />
          </>)}
          {room.mode === '2v2' && (
            <div className={styles.teams}>
              {['Pareja A', 'Pareja B'].map((name, team) => {
                const taken = seats.filter((s) => s.seat % 2 === team).length
                // keyed by head count so the tag answers each time someone joins that pair
                return <span key={`${team}-${taken}`} className={styles.teamTag} data-team={team} data-taken={taken || undefined}>{name}</span>
              })}
            </div>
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
                canTake={!!me && !occupant && room.status === 'waiting'}
                busy={busy === `seat-${seat}`}
                onRemove={isHost && occupant && occupant.user_id !== userId ? () => setRemoving({ id: occupant.user_id, name: occupant.profile?.username ?? 'Jugador' }) : undefined}
                onTake={() => void act(`seat-${seat}`, () => roomService.takeSeat(room.id, seat))}
              />
            )
          })}
        </section>

        <aside className={styles.panel}>
          <header className={styles.head}>
            <span className={styles.modeIcon}><Icon size={26} /></span>
            <div>
              <h1 className={styles.title}>{title}</h1>
              <p className={styles.sub}>{detail}</p>
            </div>
            <button type="button" className={styles.codeChip} onClick={() => void copy('code', room.code)} aria-label={`Copiar código ${room.code}`}>
              <span className={styles.codeLabel} aria-live="polite">{copied === 'code' ? 'Copiado' : 'Código'}</span>
              <span className={styles.code}>{room.code}</span>
            </button>
          </header>

          <dl className={styles.facts}>
            <Rule label="Puntos" icon={<IconTrophy />} value={String(room.rules.target)} />
            <Rule label="Acceso" icon={room.visibility === 'public' ? <IconGlobe /> : <IconKey />} value={room.visibility === 'public' ? 'Pública' : 'Con código'} />
          </dl>

          <div className={styles.rules}>
            <dl>
              <Rule label="Tranca" icon={<IconScale />} value={room.rules.tranca === 'team' ? 'Menor pareja' : 'Menor mano'} />
              <Rule label="Capicúa" icon={<IconDie />} value={room.rules.capicua ? `+${room.rules.capicua}` : 'No'} />
              <Rule label="Pase corrido" icon={<IconRun />} value={room.rules.paseCorrido ? `+${room.rules.paseCorrido}` : 'No'} />
            </dl>
            {isHost && room.status !== 'playing' && (
              <button type="button" className={styles.edit} onClick={() => setEdit((e) => ({ open: true, n: e.n + 1 }))}><IconSliders />Editar mesa</button>
            )}
          </div>

          <div className={styles.cta}>
            {status && (
              <p className={styles.status}>
                <span className={styles.pips} aria-hidden>
                  {Array.from({ length: capacity }, (_, seat) => {
                    const s = seats.find((x) => x.seat === seat)
                    return <i key={seat} data-state={!s ? undefined : s.ready || s.user_id === room.host_id ? 'ready' : 'seated'} />
                  })}
                </span>
                <span aria-live="polite">{status}</span>
              </p>
            )}
            {!me ? (watching && !canSit ? (
              <p className={styles.hint} aria-live="polite">Estás de espectador. Podrás sentarte cuando alguien salga de la mesa.</p>
            ) : (
              <Button size="lg" loading={busy === 'join'} onClick={() => void act('join', () => lobbyService.joinRoom(room.code))}>{canSit ? 'Sentarme en esta mesa' : 'Espectear'}</Button>
            )) : isHost ? (
              <Button size="lg" variant={canStart ? 'primary' : 'quiet'} disabled={!canStart} loading={busy === 'start'} onClick={() => void act('start', () => roomService.start(room.id))}>
                <IconPlayTri />{room.status === 'finished' ? 'Revancha' : 'Empezar partida'}
              </Button>
            ) : (
              <Button size="lg" variant={me.ready ? 'quiet' : 'primary'} loading={busy === 'ready'} onClick={() => void act('ready', () => roomService.setReady(room.id, !me.ready))}>
                {me.ready ? 'Ya no estoy listo' : 'Estoy listo'}
              </Button>
            )}
            <Button size="lg" variant={inviteNext ? 'primary' : 'quiet'} onClick={() => void invite()}><IconLink /><span aria-live="polite">{copied === 'link' ? 'Enlace copiado' : nativeApp && !publicAppUrl ? 'Compartir código' : 'Invitar por enlace'}</span></Button>
          </div>

          {room.mode === '2v2' && me && !full && room.status === 'waiting' && <p className={styles.hint}>Toca un asiento libre para cambiarte de pareja.</p>}
          {spectators.length > 0 && <p className={styles.hint}>Espectadores: {spectators.map((s) => s.profile?.username ?? 'Jugador').join(', ')}</p>}

          {(me || watching) && (
            <footer className={styles.foot}>
              <Button variant="ghost" loading={busy === 'leave'} onClick={() => void act('leave', async () => { await roomService.leave(room.id); navigate('/', { viewTransition: true }) })}>
                <IconLogout />{me ? 'Salir de la mesa' : 'Dejar de espectear'}
              </Button>
              {isHost && room.status !== 'playing' && (
                <Button variant="ghost" className={styles.danger} onClick={() => setConfirmDisband(true)}>
                  <IconTrash />Cerrar mesa
                </Button>
              )}
            </footer>
          )}
        </aside>
      </main>
      {isHost && edit.n > 0 && (
        <CreateRoomDialog key={edit.n} open={edit.open} room={room} seated={seats.length} onSaved={() => void load()} onClose={() => setEdit((e) => ({ ...e, open: false }))} />
      )}
      {removing && <RemovePlayerDialog roomId={room.id} player={removing} onClose={() => setRemoving(null)} onDone={load} />}
      <ExitDialog
        open={confirmDisband}
        title="¿Cerrar la mesa?"
        message="Los jugadores volverán al lobby. El código de la mesa dejará de funcionar."
        cancel="Cancelar"
        confirm="Cerrar mesa"
        busy={busy === 'disband'}
        onClose={() => setConfirmDisband(false)}
        onConfirm={() => void act('disband', async () => {
          await roomService.disband(room.id)
          navigate('/', { replace: true, viewTransition: true })
        })}
      />
    </div>
  )
}

/** Lights up when the host changes it, so nobody misses a new rule. */
function Rule({ label, icon, value }: { label: string; icon: ReactNode; value: string }) {
  const first = useRef(value)
  return <div><dt>{icon}{label}</dt><dd key={value} data-changed={value !== first.current || undefined}>{value}</dd></div>
}
