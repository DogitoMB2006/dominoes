import { Link, useRouteError } from 'react-router'
import styles from './Splash.module.css'

export function RouteError() {
  const error = useRouteError()
  if (import.meta.env.DEV) console.error(error)
  return (
    <div className={styles.splash} style={{ gridAutoFlow: 'row', textAlign: 'center', gap: 16 }}>
      <h1 style={{ fontFamily: 'var(--font-display)' }}>Se trancó la mesa</h1>
      <p style={{ color: 'var(--text-2)' }}>Esta pantalla no cargó. Vuelve al lobby e inténtalo de nuevo.</p>
      <Link to="/">Ir al lobby</Link>
    </div>
  )
}
