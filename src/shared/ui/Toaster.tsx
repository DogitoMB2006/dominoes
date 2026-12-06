import { useToastStore } from './toast'
import styles from './Toaster.module.css'

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts)
  return (
    <div className={styles.region} role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={styles.toast} data-tone={t.tone}>{t.text}</div>
      ))}
    </div>
  )
}
