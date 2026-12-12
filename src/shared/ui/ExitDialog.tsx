import { Button } from './Button'
import { Dialog } from './Dialog'
import { IconLogout } from './icons'
import styles from './ExitDialog.module.css'

interface Props {
  open: boolean
  title: string
  message: string
  cancel: string
  confirm: string
  busy: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ExitDialog({ open, title, message, cancel, confirm, busy, onClose, onConfirm }: Props) {
  return (
    <Dialog open={open} title={title} subtitle={message} className={styles.exit}
      hideClose dismissible={!busy} onClose={onClose}
      art={<span className={styles.crest} aria-hidden />}>
      <div className={styles.actions}>
        <Button variant="quiet" disabled={busy} onClick={onClose}>{cancel}</Button>
        <Button variant="quiet" loading={busy} onClick={onConfirm}>
          <IconLogout />{confirm}
        </Button>
      </div>
    </Dialog>
  )
}
