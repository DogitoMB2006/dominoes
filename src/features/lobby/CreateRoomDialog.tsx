import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '@/shared/ui/Dialog'
import { Segmented } from '@/shared/ui/Segmented'
import { Button } from '@/shared/ui/Button'
import { errorMessage } from '@/shared/supabase/errors'
import type { RoomMode, Rules } from '@/features/game/engine/types'
import { lobbyService } from './lobbyService'
import styles from './LobbyPage.module.css'

type Bonus = '0' | '25' | '50'

export function CreateRoomDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState<RoomMode>('2v2')
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [target, setTarget] = useState<'100' | '150' | '200' | '300'>('200')
  const [tranca, setTranca] = useState<Rules['tranca']>('individual')
  const [capicua, setCapicua] = useState<Bonus>('25')
  const [pase, setPase] = useState<Bonus>('25')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function create() {
    setBusy(true)
    setError(null)
    try {
      const id = await lobbyService.createRoom(mode, visibility, {
        target: Number(target), tranca: mode === '2v2' ? tranca : 'individual', capicua: Number(capicua), paseCorrido: Number(pase),
      })
      navigate(`/sala/${id}`, { viewTransition: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  const bonusOptions = [
    { value: '25' as const, label: '+25' },
    { value: '50' as const, label: '+50' },
    { value: '0' as const, label: 'No' },
  ]

  return (
    <Dialog open={open} onClose={onClose} title="Nueva mesa">
      <div className={styles.formGrid}>
        <Segmented label="Modo" value={mode} onChange={setMode} options={[
          { value: '2v2', label: '2 vs 2', detail: 'Por parejas' },
          { value: '1v1v1', label: '3 jugadores', detail: 'Cada uno solo' },
          { value: '1v1', label: '1 vs 1', detail: 'Mano a mano' },
        ]} />
        <Segmented label="Partida a" value={target} onChange={setTarget} options={[
          { value: '100', label: '100' }, { value: '150', label: '150' }, { value: '200', label: '200' }, { value: '300', label: '300' },
        ]} />
        {mode === '2v2' && <Segmented label="Si se tranca, gana" value={tranca} onChange={setTranca} options={[
          { value: 'individual', label: 'Menor mano', detail: 'Suma individual' },
          { value: 'team', label: 'Menor pareja', detail: 'Suma por equipo' },
        ]} />}
        <div className={styles.twoCol}>
          <Segmented label="Capicúa" value={capicua} onChange={setCapicua} options={bonusOptions} />
          <Segmented label="Pase corrido" value={pase} onChange={setPase} options={bonusOptions} />
        </div>
        <Segmented label="Quién puede entrar" value={visibility} onChange={setVisibility} options={[
          { value: 'public', label: 'Cualquiera', detail: 'Sale en el lobby' },
          { value: 'private', label: 'Con código', detail: 'Solo invitados' },
        ]} />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <Button size="lg" onClick={() => void create()} loading={busy}>Abrir mesa</Button>
      </div>
    </Dialog>
  )
}
