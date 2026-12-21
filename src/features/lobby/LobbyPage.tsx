import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { AppHeader } from '@/app/AppHeader'
import { Button } from '@/shared/ui/Button'
import { errorMessage } from '@/shared/supabase/errors'
import { toast } from '@/shared/ui/toast'
import { useUserId } from '@/features/auth/sessionStore'
import type { RoomMode } from '@/features/game/engine/types'
import { type IconProps, IconDuel, IconGrid, IconHash, IconPairs, IconPeople, IconPlus, IconRefresh, IconTrio } from '@/shared/ui/icons'
import { gameTransport } from '@/features/game/services'
import { lobbyService, type LobbyRoom } from './lobbyService'
import { CreateRoomDialog } from './CreateRoomDialog'
import { RoomRow } from './RoomRow'
import { EmptyTables } from './EmptyTables'
import styles from './LobbyPage.module.css'

const REFRESH_MS = 15_000
const CODE_FORM = 'code-form'
const FILTERS: { value: RoomMode | null; label: string; Icon: (p: IconProps) => React.ReactNode }[] = [
  { value: null, label: 'Todas', Icon: IconGrid },
  { value: '1v1', label: '1 vs 1', Icon: IconDuel },
  { value: '2v2', label: '2 vs 2', Icon: IconPairs },
  { value: '1v1v1', label: '3 jugadores', Icon: IconTrio },
]

export function LobbyPage() {
  const userId = useUserId()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState<LobbyRoom[] | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState<string | null>(null)
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null)
  const [mode, setMode] = useState<RoomMode | null>(null)
  const [spin, setSpin] = useState(0)
  const [filtering, setFiltering] = useState(false)
  const lastReq = useRef(0)
  const checkingSeat = checkedUserId !== userId

  const refresh = useCallback(async () => {
    const req = ++lastReq.current
    try {
      const page = await lobbyService.listRooms(undefined, mode ?? undefined)
      if (req !== lastReq.current) return // a newer filter/refresh already answered
      setRooms(page.rooms)
      setHasMore(page.hasMore)
    } catch (err) {
      if (req !== lastReq.current) return
      toast(errorMessage(err), 'error')
      setRooms((r) => r ?? [])
    } finally {
      if (req === lastReq.current) setFiltering(false)
    }
  }, [mode])

  useEffect(() => {
    if (checkingSeat) return
    void refresh()
    // poll only while the tab is visible; no platform-wide realtime subscription
    const id = setInterval(() => document.visibilityState === 'visible' && void refresh(), REFRESH_MS)
    return () => clearInterval(id)
  }, [checkingSeat, refresh])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    void Promise.all([
      lobbyService.myActiveRoom(userId),
      gameTransport.savedResult().catch(() => null),
    ]).then(([roomId, result]) => {
      if (cancelled) return
      // a match that ended without them: its final screen comes first
      if (result && (!roomId || roomId === result.room.id)) navigate(`/partida/${result.id}`, { replace: true })
      else if (roomId) navigate(`/sala/${roomId}`, { replace: true })
      else setCheckedUserId(userId)
    }).catch((err) => {
      if (cancelled) return
      toast(errorMessage(err), 'error')
      setCheckedUserId(userId)
    })
    return () => { cancelled = true }
  }, [userId, navigate])

  async function loadMore() {
    const last = rooms?.at(-1)
    if (!last) return
    setLoadingMore(true)
    try {
      const page = await lobbyService.listRooms(last, mode ?? undefined)
      setRooms((r) => [...(r ?? []), ...page.rooms])
      setHasMore(page.hasMore)
    } finally {
      setLoadingMore(false)
    }
  }

  const join = useCallback(async (code: string, busyKey = code) => {
    setJoining(busyKey)
    try {
      const id = await lobbyService.joinRoom(code)
      navigate(`/sala/${id}`, { viewTransition: true })
    } catch (err) {
      toast(errorMessage(err), 'error')
      setJoining(null)
    }
  }, [navigate])

  const [params, setParams] = useSearchParams()
  const invite = params.get('mesa')
  useEffect(() => {
    if (checkingSeat || !invite) return
    setParams({}, { replace: true })
    void join(invite)
  }, [checkingSeat, invite, join, setParams])

  function pickMode(next: RoomMode | null) {
    if (next === mode) return
    setFiltering(true) // keep the current list on screen, dimmed, until the new one arrives
    setMode(next)
  }

  function joinByCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const code = String(new FormData(e.currentTarget).get('code')).trim().toUpperCase()
    if (code.length === 5) void join(code, CODE_FORM)
    else toast('El código tiene 5 caracteres.', 'error')
  }

  if (checkingSeat) {
    return (
      <div className={styles.shell}>
        <AppHeader />
        <main className={styles.main} aria-busy="true" aria-label="Cargando" />
      </div>
    )
  }

  return (
    <div className={styles.shell}>
      <AppHeader />
      <main className={styles.main}>
        <div className={styles.actions}>
          <form className={styles.codeForm} onSubmit={joinByCode}>
            <label className={styles.codeField}>
              <span className="visually-hidden">Código de sala</span>
              <IconHash size={18} />
              <input name="code" className={styles.codeInput} placeholder="CÓDIGO" maxLength={5} autoComplete="off" autoCapitalize="characters" autoCorrect="off" enterKeyHint="go" spellCheck={false} />
            </label>
            <Button type="submit" variant="quiet" loading={joining === CODE_FORM}><IconPeople size={18} />Unirme</Button>
          </form>
          <Button onClick={() => setCreating(true)} className={styles.create}><IconPlus size={18} />Crear mesa</Button>
        </div>

        <section aria-labelledby="rooms-heading" className={styles.listWrap}>
          <div className={styles.listHead}>
            <h1 id="rooms-heading" className="visually-hidden">Lista de mesas</h1>
            <div className={styles.filters} role="group" aria-label="Filtrar por modo">
              {FILTERS.map(({ value, label, Icon }) => (
                <button key={label} type="button" className={styles.chip} aria-pressed={mode === value} onClick={() => pickMode(value)}>
                  <Icon />{label}
                </button>
              ))}
            </div>
            <div className={styles.status}>
              <button type="button" className={styles.refresh} onClick={() => { setSpin((n) => n + 1); void refresh() }} aria-label="Actualizar lista">
                <span style={{ '--turns': spin } as React.CSSProperties}><IconRefresh size={18} /></span>
              </button>
            </div>
          </div>

          <div className={styles.results} aria-busy={filtering || rooms === null}>
          {rooms === null ? (
            <ul className={styles.list} aria-busy>
              {[0, 1, 2].map((i) => <li key={i} className={styles.skeleton} />)}
            </ul>
          ) : rooms.length === 0 ? (
            <EmptyTables filtered={mode !== null} onCreate={() => setCreating(true)} />
          ) : (
            <ul className={styles.list}>
              {rooms.map((r, i) => (
                <RoomRow key={r.id} room={r} index={i} joining={joining === r.code} onJoin={() => void join(r.code)} />
              ))}
            </ul>
          )}
          </div>
          {hasMore && (
            <Button variant="ghost" onClick={() => void loadMore()} loading={loadingMore} className={styles.more}>Ver más mesas</Button>
          )}
        </section>
      </main>
      <CreateRoomDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  )
}
