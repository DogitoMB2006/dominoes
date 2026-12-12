import { useEffect, useId, useRef, type ReactNode } from 'react'
import styles from './Dialog.module.css'

interface Props {
  open: boolean
  title: string
  onClose: () => void
  dismissible?: boolean
  hideClose?: boolean
  /** Hero header: centered art + title + subtitle, close button in the corner. */
  subtitle?: string
  art?: ReactNode
  className?: string
  children: ReactNode
}

/** Native <dialog>: focus trap, Esc and inert background come from the platform. */
export function Dialog({ open, title, onClose, dismissible = true, hideClose = false, subtitle, art, className, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={className ? `${styles.dialog} ${className}` : styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => { if (!dismissible) e.preventDefault() }}
      onClick={(e) => dismissible && e.target === e.currentTarget && onClose()}
    >
      <div className={styles.panel}>
        <header className={styles.header} data-hero={subtitle || art ? '' : undefined}>
          {art}
          <h2 id={titleId} className={styles.title}>{title}</h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          {!hideClose && <button type="button" className={styles.close} onClick={onClose} disabled={!dismissible} aria-label="Cerrar">
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>}
        </header>
        {children}
      </div>
    </dialog>
  )
}
