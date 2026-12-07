import { useId, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '@/shared/ui/Dialog'
import { Button } from '@/shared/ui/Button'
import {
  IconCards, IconDie, IconDuel, IconGamepad, IconGlobe, IconInfo, IconKey, IconLock,
  IconPeople, IconPlayTri, IconRun, IconScale, IconTrio, IconTrophy,
} from '@/shared/ui/icons'
import { errorMessage } from '@/shared/supabase/errors'
import type { RoomMode, Rules } from '@/features/game/engine/types'
import { lobbyService } from './lobbyService'
import { Domino } from './DominoArt'
import styles from './CreateRoomDialog.module.css'

type Bonus = '0' | '25' | '50'
interface Option<T extends string> { value: T; label: string; detail?: string; icon?: ReactNode }

const BONUS: Option<Bonus>[] = [{ value: '25', label: '+25' }, { value: '50', label: '+50' }, { value: '0', label: 'No' }]

export function CreateRoomDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState<RoomMode>('2v2')
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [target, setTarget] = useState<'100' | '150' | '200' | '300'>('200')
  const [tranca, setTranca] = useState<Rules['tranca']>('individual')
  const [capicua, setCapicua] = useState<Bonus>('25')
  const [pase, setPase] = useState<Bonus>('25')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function create() {
    setBusy(true)
    setError(null)
    try {
      const id = await lobbyService.createRoom(mode, visibility, {
        target: Number(target), tranca: mode === '2v2' ? tranca : 'individual', capicua: Number(capicua), paseCorrido: Number(pase),
      })
      navigate(`/sala/${id}`, { viewTransition: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  let i = 0 // stagger index, in visual order
  return (
    <Dialog open={open} onClose={onClose} className={styles.dialog} title="Crear mesa"
      subtitle="Configura tu partida y comparte el código con tus amigos." art={<Emblem />}>
      <div className={styles.form}>
        <Choices i={i++} kind="card" label="Modo de juego" icon={<IconGamepad />} value={mode} onChange={setMode} options={[
          { value: '2v2', label: '2 vs 2', detail: 'Por parejas', icon: <IconPeople size={26} /> },
          { value: '1v1v1', label: '3 jugadores', detail: 'Cada uno solo', icon: <IconTrio size={26} /> },
          { value: '1v1', label: '1 vs 1', detail: 'Mano a mano', icon: <IconDuel size={26} /> },
        ]} />
        <Choices i={i++} kind="pill" label="Partida a" icon={<IconTrophy />} value={target} onChange={setTarget} inline options={[
          { value: '100', label: '100' }, { value: '150', label: '150' }, { value: '200', label: '200' }, { value: '300', label: '300' },
        ]} />
        {mode === '2v2' && (
          <Choices i={i++} kind="row" label="Si se tranca, gana" icon={<IconScale />} value={tranca} onChange={setTranca} options={[
            { value: 'individual', label: 'Menor mano', detail: 'Suma individual', icon: <IconCards size={24} /> },
            { value: 'team', label: 'Menor pareja', detail: 'Suma por equipo', icon: <IconPeople size={24} /> },
          ]} />
        )}
        <div className={styles.split} style={{ '--i': i++ } as React.CSSProperties}>
          <Choices kind="pill" label="Capicúa" icon={<IconDie />} value={capicua} onChange={setCapicua} options={BONUS}
            info="Puntos extra si cierras la mano con una ficha que entra por las dos puntas." />
          <Choices kind="pill" label="Pase corrido" icon={<IconRun />} value={pase} onChange={setPase} options={BONUS}
            info="Puntos extra cuando juegas y todos los demás pasan seguidos." />
        </div>
        <Choices i={i++} kind="row" label="Quién puede entrar" icon={<IconLock />} value={visibility} onChange={setVisibility} options={[
          { value: 'public', label: 'Cualquiera', detail: 'Sale en el lobby', icon: <IconGlobe size={24} /> },
          { value: 'private', label: 'Con código', detail: 'Solo invitados', icon: <IconKey size={24} /> },
        ]} />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.footer} style={{ '--i': i } as React.CSSProperties}>
          <Button size="lg" onClick={() => void create()} loading={busy} className={styles.cta}><IconPlayTri size={20} />Crear mesa</Button>
        </div>
      </div>
    </Dialog>
  )
}

/** Radio group: native radios keep arrow-key navigation; `kind` picks the look. */
function Choices<T extends string>({ label, icon, info, value, options, onChange, kind, inline, i }: {
  label: string; icon: ReactNode; info?: string; value: T; options: Option<T>[]; onChange: (v: T) => void
  kind: 'card' | 'row' | 'pill'; inline?: boolean; i?: number
}) {
  const name = useId()
  const tip = useId()
  const anchor = `--tip-${tip.replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <fieldset className={styles.group} data-inline={inline || undefined} style={i === undefined ? undefined : { '--i': i } as React.CSSProperties}>
      <legend className={styles.legend}>
        <span className={styles.legendIcon}>{icon}</span>
        {label}
        {info && (
          <>
            <button type="button" className={styles.info} popoverTarget={tip} aria-label={`Qué es ${label}`} style={{ anchorName: anchor } as React.CSSProperties}><IconInfo size={18} /></button>
            <span id={tip} popover="auto" className={styles.tip} style={{ positionAnchor: anchor } as React.CSSProperties}>{info}</span>
          </>
        )}
      </legend>
      <div className={styles.options} data-kind={kind}>
        {options.map((o) => (
          <label key={o.value} className={styles.option} data-kind={kind} data-checked={o.value === value || undefined}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="visually-hidden" />
            {o.icon && <span className={styles.optIcon}>{o.icon}</span>}
            <span className={styles.optText}>
              <span className={styles.optLabel}>{o.label}</span>
              {o.detail && <span className={styles.optDetail}>{o.detail}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Emblem() {
  const sheen = useId()
  return (
    <svg className={styles.emblem} viewBox="0 0 120 80" width="96" height="64" aria-hidden>
      <defs>
        <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="translate(22 0) scale(0.82) rotate(-14 22 43)"><g className={styles.emA}><Domino top={2} bottom={3} sheen={sheen} /></g></g>
      <g transform="translate(60 2) scale(0.82) rotate(12 22 43)"><g className={styles.emB}><Domino top={6} bottom={4} sheen={sheen} /></g></g>
    </svg>
  )
}
