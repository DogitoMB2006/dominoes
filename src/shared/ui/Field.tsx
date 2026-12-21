import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import styles from './Field.module.css'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string | null
  /** a button inside the input's right edge */
  trailing?: ReactNode
}

export function Field({ label, hint, error, trailing, ...rest }: Props) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>{label}</label>
      <div className={styles.control}>
        <input id={id} className={styles.input} data-trailing={!!trailing || undefined} aria-invalid={!!error || undefined} aria-describedby={describedBy} {...rest} />
        {trailing}
      </div>
      {error ? (
        <p id={`${id}-err`} className={styles.error}>{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className={styles.hint}>{hint}</p>
      ) : null}
    </div>
  )
}
