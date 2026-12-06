import { useId } from 'react'
import styles from './Segmented.module.css'

interface Option<T extends string> { value: T; label: string; detail?: string }

interface Props<T extends string> {
  label: string
  value: T
  options: Option<T>[]
  onChange: (v: T) => void
}

/** Radio group styled as a segmented control; keyboard arrows come from native radios. */
export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  const name = useId()
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.track}>
        {options.map((o) => (
          <label key={o.value} className={styles.option} data-checked={o.value === value || undefined}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="visually-hidden" />
            <span className={styles.text}>{o.label}</span>
            {o.detail && <span className={styles.detail}>{o.detail}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
