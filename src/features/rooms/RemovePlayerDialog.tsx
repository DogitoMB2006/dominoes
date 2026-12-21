import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { toast } from '@/shared/ui/toast'
import { errorMessage } from '@/shared/supabase/errors'
import { roomService } from './roomService'
import styles from './RemovePlayerDialog.module.css'

interface Props {
  roomId: string
  player: { id: string; name: string }
  inMatch?: boolean
  onClose: () => void
  onDone: () => Promise<unknown>
}

/** The host frees someone's seat: up to the stands, or out of the room. */
export function RemovePlayerDialog({ roomId, player, inMatch, onClose, onDone }: Props) {
  const [busy, setBusy] = useState<'watch' | 'out' | null>(null)

  async function remove(watch: boolean) {
    setBusy(watch ? 'watch' : 'out')
    try {
      await roomService.remove(roomId, player.id, watch)
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
    // also after an error: the player may have left or come back meanwhile
    await onDone()
    onClose()
  }

  return (
    <Dialog open title={`¿Quitar a ${player.name}?`} className={styles.dialog} dismissible={!busy} onClose={onClose}
      subtitle={inMatch ? 'Sus fichas se jugarán solas hasta terminar la partida.' : 'Su asiento quedará libre.'}>
      <div className={styles.actions}>
        <Button size="lg" disabled={!!busy} loading={busy === 'watch'} onClick={() => void remove(true)}>Pasar a espectador</Button>
        <Button size="lg" variant="quiet" className={styles.out} disabled={!!busy} loading={busy === 'out'} onClick={() => void remove(false)}>Sacar de la sala</Button>
      </div>
    </Dialog>
  )
}
