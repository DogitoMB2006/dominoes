import { usePrefs } from '@/shared/prefs/prefsStore'
import styles from './PrefsMenu.module.css'

const items = [
  { key: 'reduceMotion', label: 'Reducir animaciones', detail: 'Fundidos cortos en lugar de vuelos' },
  { key: 'effects', label: 'Efectos de mesa', detail: 'Capicúa, pase corrido, victoria' },
  { key: 'sound', label: 'Sonido', detail: 'Golpe de ficha y avisos' },
] as const

/** Native popover: light-dismiss and Esc for free. With `external`, the app nav's Ajustes tab is the trigger. */
export function PrefsMenu({ external = false }: { external?: boolean }) {
  const prefs = usePrefs()
  return (
    <>
      {!external && <button type="button" className={styles.trigger} popoverTarget="prefs-menu" aria-label="Ajustes">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="16" cy="7" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="8" cy="17" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>}
      <div id="prefs-menu" popover="auto" className={styles.menu} data-external={external || undefined}>
        <p className={styles.heading}>Ajustes de esta pantalla</p>
        {items.map((it) => (
          <label key={it.key} className={styles.row}>
            <span>
              <span className={styles.label}>{it.label}</span>
              <span className={styles.detail}>{it.detail}</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              className={styles.switch}
              checked={prefs[it.key]}
              onChange={(e) => prefs.set({ [it.key]: e.target.checked })}
            />
          </label>
        ))}
      </div>
    </>
  )
}
