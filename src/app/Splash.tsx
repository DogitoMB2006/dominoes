import styles from './Splash.module.css'

export function Splash() {
  return (
    <div className={styles.splash} role="status" aria-label="Cargando">
      <span className={styles.pip} />
      <span className={styles.pip} />
      <span className={styles.pip} />
    </div>
  )
}
