import { Button } from '@/shared/ui/Button'
import { IconPlus } from '@/shared/ui/icons'
import { Domino } from './DominoArt'
import styles from './EmptyTables.module.css'

export function EmptyTables({ onCreate, filtered }: { onCreate: () => void; filtered: boolean }) {
  return (
    <div className={styles.panel}>
      <svg className={styles.art} viewBox="0 0 220 150" aria-hidden>
        <defs>
          <linearGradient id="empty-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="empty-shadow">
            <stop offset="0" stopColor="#000" stopOpacity="0.45" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse className={styles.shadow} cx="110" cy="134" rx="62" ry="9" fill="url(#empty-shadow)" />
        <g transform="translate(66 34) rotate(-14 22 42)">
          <g className={styles.tileA}><Domino top={6} bottom={3} sheen="empty-sheen" /></g>
        </g>
        <g transform="translate(112 30) rotate(11 22 42)">
          <g className={styles.tileB}><Domino top={5} bottom={5} sheen="empty-sheen" /></g>
        </g>
        <g className={styles.sparks} stroke="var(--brass)" strokeWidth="2" strokeLinecap="round">
          <path className={styles.spark} d="M48 40l-8-6M44 58h-10M52 24l-4-9" />
          <path className={styles.spark} d="M172 36l8-6M176 54h10M166 20l4-9" />
        </g>
      </svg>

      <h2 className={styles.title}>{filtered ? 'No hay mesas de este tipo' : 'No hay mesas abiertas'}</h2>
      <p className={styles.text}>Aún no hay partidas disponibles. Sé el primero en crear una.</p>
      <Button onClick={onCreate} className={styles.cta}><IconPlus size={18} />Crear mesa</Button>

      <div className={styles.ornament} aria-hidden>
        <span />
        <svg viewBox="0 0 24 16" width="22" height="15"><path d="M3 13L1.5 4l5.5 4.5L12 1.5l5 7L22.5 4 21 13z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        <span />
      </div>
    </div>
  )
}
