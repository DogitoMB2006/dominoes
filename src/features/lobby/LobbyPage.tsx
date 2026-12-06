import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AppHeader } from '@/app/AppHeader'
import { Button } from '@/shared/ui/Button'
import { errorMessage } from '@/shared/supabase/errors'
import { toast } from '@/shared/ui/toast'
import { useUserId } from '@/features/auth/sessionStore'
import { lobbyService, type LobbyRoom } from './lobbyService'
import { CreateRoomDialog } from './CreateRoomDialog'
import { RoomRow } from './RoomRow'
import styles from './LobbyPage.module.css'

const REFRESH_MS = 15_000
const CODE_FORM = 'code-form'

export function LobbyPage() {
  const userId = useUserId()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState<LobbyRoom[] | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState<string | null>(null)
  const [active, setActive] = useState<{ room_id: string; rooms: { code: string } } | null>(null)

  const refresh = useCallback(async () => {
    try {
      const page = await lobbyService.listRooms()
      setRooms(page.rooms)
      setHasMore(page.hasMore)
    } catch (err) {
      toast(errorMessage(err), 'error')
      setRooms((r) => r ?? [])
    }
  }, [])

  useEffect(() => {
    void refresh()
    // poll only while the tab is visible; no platform-wide realtime subscription
    const id = setInterval(() => document.visibilityState === 'visible' && void refresh(), REFRESH_MS)
    return () => clearInterval(id)
  }, [refresh])

  useEffect(() => {
    if (userId) void lobbyService.myActiveRoom(userId).then(setActive)
  }, [userId])

  async function loadMore() {
    const last = rooms?.at(-1)
    if (!last) return
    setLoadingMore(true)
    try {
      const page = await lobbyService.listRooms(last)
      setRooms((r) => [...(r ?? []), ...page.rooms])
      setHasMore(page.hasMore)
    } finally {
      setLoadingMore(false)
    }
  }

  async function join(code: string, busyKey = code) {
    setJoining(busyKey)
    try {
      const id = await lobbyService.joinRoom(code)
      navigate(`/sala/${id}`, { viewTransition: true })
    } catch (err) {
      toast(errorMessage(err), 'error')
      setJoining(null)
    }
  }

  function joinByCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const code = String(new FormData(e.currentTarget).get('code')).trim().toUpperCase()
    if (code.length === 5) void join(code, CODE_FORM)
    else toast('El código tiene 5 caracteres.', 'error')
  }

  return (
    <div className={styles.shell}>
      <AppHeader />
      <main className={styles.main}>
        <section className={styles.top}>
          <div>
            <h1 className={styles.heading}>Mesas abiertas</h1>
            <p className={styles.sub}>Siéntate en una mesa o abre la tuya y comparte el código.</p>
          </div>
          <div className={styles.actions}>
            <form className={styles.codeForm} onSubmit={joinByCode}>
              <label htmlFor="room-code" className="visually-hidden">Código de sala</label>
              <input id="room-code" name="code" className={styles.codeInput} placeholder="CÓDIGO" maxLength={5} autoComplete="off" autoCapitalize="characters" autoCorrect="off" enterKeyHint="go" spellCheck={false} />
              <Button type="submit" variant="quiet" loading={joining === CODE_FORM}>Unirme</Button>
            </form>
            <Button onClick={() => setCreating(true)}>Crear mesa</Button>
          </div>
        </section>

        {active && (
          <Link to={`/sala/${active.room_id}`} className={styles.activeBanner} viewTransition>
            <span className={styles.liveDot} aria-hidden />
            Sigues sentado en la mesa <strong>{active.rooms.code}</strong>
            <span className={styles.bannerCta}>Volver</span>
          </Link>
        )}

        <section aria-labelledby="rooms-heading" className={styles.listWrap}>
          <div className={styles.listHead}>
            <h2 id="rooms-heading" className="visually-hidden">Lista de mesas</h2>
            <span className={styles.count}>{rooms ? `${rooms.length}${hasMore ? '+' : ''} mesas esperando` : 'Buscando mesas…'}</span>
            <button type="button" className={styles.refresh} onClick={() => void refresh()} aria-label="Actualizar lista">
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3.2h-3.2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>

          {rooms === null ? (
            <ul className={styles.list} aria-busy>
              {[0, 1, 2].map((i) => <li key={i} className={styles.skeleton} />)}
            </ul>
          ) : rooms.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No hay mesas abiertas</p>
            </div>
          ) : (
            <ul className={styles.list}>
              {rooms.map((r, i) => (
                <RoomRow key={r.id} room={r} index={i} joining={joining === r.code} onJoin={() => void join(r.code)} />
              ))}
            </ul>
          )}
          {hasMore && (
            <Button variant="ghost" onClick={() => void loadMore()} loading={loadingMore} className={styles.more}>Ver más mesas</Button>
          )}
        </section>
      </main>
      <CreateRoomDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  )
}
