import { useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Dialog } from '@/shared/ui/Dialog'
import { Button } from '@/shared/ui/Button'
import {
  IconCheck, IconChevron, IconDie, IconDuel, IconGamepad, IconGlobe, IconInfo, IconKey, IconLock,
  IconPeople, IconPlus, IconRun, IconScale, IconSliders, IconTrio, IconTrophy,
} from '@/shared/ui/icons'
import { errorMessage } from '@/shared/supabase/errors'
import type { RoomMode, Rules } from '@/features/game/engine/types'
import { playersOf } from '@/features/game/engine/rules'
import { roomService, type Room } from '@/features/rooms/roomService'
import { lobbyService } from './lobbyService'
import { Domino } from './DominoArt'
import styles from './CreateRoomDialog.module.css'

interface Option<T extends string> { value: T; label: string; icon?: ReactNode; disabled?: boolean }

const BONUS: Option<string>[] = [{ value: '25', label: '+25' }, { value: '50', label: '+50' }, { value: '0', label: 'No' }]

interface Props {
  open: boolean
  onClose: () => void
  /** Edits this room instead of creating one. The fields are read on mount. */
  room?: Room
  /** players already at that room's table */
  seated?: number
  onSaved?: () => void
}

export function CreateRoomDialog({ open, onClose, room, seated = 0, onSaved }: Props) {
  const navigate = useNavigate()
  const [mode, setMode] = useState<RoomMode>(room?.mode ?? '2v2')
  const [visibility, setVisibility] = useState<Room['visibility']>(room?.visibility ?? 'public')
  const [target, setTarget] = useState(String(room?.rules.target ?? 200))
  const [tranca, setTranca] = useState<Rules['tranca']>(room?.rules.tranca ?? 'individual')
  const [capicua, setCapicua] = useState(String(room?.rules.capicua ?? 25))
  const [pase, setPase] = useState(String(room?.rules.paseCorrido ?? 25))
  const [special, setSpecial] = useState(false)
  const specialId = useId()
  const specialRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      const rules: Rules = {
        target: Number(target), tranca: mode === '2v2' ? tranca : 'individual', capicua: Number(capicua), paseCorrido: Number(pase),
      }
      if (room) {
        await roomService.update(room.id, mode, visibility, rules)
        setBusy(false)
        onSaved?.()
        return onClose()
      }
      const id = await lobbyService.createRoom(mode, visibility, rules)
      navigate(`/sala/${id}`, { viewTransition: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} className={styles.dialog} title={room ? 'Editar mesa' : 'Crear mesa'} dismissible={!room || !busy} art={<Emblem />}>
      <div className={styles.form}>
        <Choices i={0} kind="card" label="Modo de juego" icon={<IconGamepad />} value={mode} onChange={setMode} options={([
          { value: '1v1', label: '1 vs 1', icon: <IconDuel size={30} /> },
          { value: '1v1v1', label: '3 jugadores', icon: <IconTrio size={30} /> },
          { value: '2v2', label: '2 vs 2', icon: <IconPeople size={30} /> },
        ] as Option<RoomMode>[]).map((o) => ({ ...o, disabled: playersOf(o.value) < seated }))} />
        {seated > 2 && <p className={styles.note}>Hay {seated} jugadores sentados. Los modos apagados son para menos.</p>}
        <Choices i={1} kind="segment" label="Puntos" icon={<IconTrophy />} value={target} onChange={setTarget} options={[
          { value: '100', label: '100' }, { value: '150', label: '150' }, { value: '200', label: '200' }, { value: '300', label: '300' },
        ]} />
        <Choices i={2} kind="row" label="Acceso" icon={<IconLock />} value={visibility} onChange={setVisibility} options={[
          { value: 'public', label: 'Pública', icon: <IconGlobe size={26} /> },
          { value: 'private', label: 'Con código', icon: <IconKey size={26} /> },
        ]} />

        <div ref={specialRef} className={styles.special} data-open={special || undefined} style={{ '--i': 3 } as CSSProperties}>
          <button type="button" className={styles.specialToggle} aria-expanded={special} aria-controls={specialId} onClick={() => setSpecial(!special)}>
            <span className={styles.legendIcon}><IconSliders /></span>
            Reglas especiales
            <span className={styles.chevron}><IconChevron size={24} /></span>
          </button>
          <div id={specialId} className={styles.reveal} inert={!special}
            // once unfolded, bring the last rule into view on short screens
            onTransitionEnd={(e) => { if (special && e.target === e.currentTarget && e.propertyName === 'grid-template-rows') specialRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }}>
            <div className={styles.rules}>
              {mode === '2v2' && (
                <Choices kind="segment" label="Si se tranca, gana" icon={<IconScale />} value={tranca} onChange={setTranca} options={[
                  { value: 'individual', label: 'Menor mano' }, { value: 'team', label: 'Menor pareja' },
                ]} info="Menor mano: gana quien tenga menos puntos. Menor pareja: gana la pareja que sume menos." />
              )}
              <div className={styles.split}>
                <Choices kind="segment" label="Capicúa" icon={<IconDie />} value={capicua} onChange={setCapicua} options={BONUS}
                  info="Puntos extra si cierras la mano con una ficha que entra por las dos puntas." />
                <Choices kind="segment" label="Pase corrido" icon={<IconRun />} value={pase} onChange={setPase} options={BONUS}
                  info="Puntos extra cuando juegas y todos los demás pasan seguidos." />
              </div>
            </div>
          </div>
        </div>

        {room && <p className={styles.note}>Si cambias el modo o las reglas, los demás tendrán que marcar «Estoy listo» otra vez.</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.footer} style={{ '--i': 4 } as CSSProperties}>
          <Button size="lg" onClick={() => void submit()} loading={busy} className={styles.cta}>{room ? 'Guardar cambios' : <><IconPlus size={24} />Crear mesa</>}</Button>
        </div>
      </div>
    </Dialog>
  )
}

/** Radio group: native radios keep arrow-key navigation; `kind` picks the look. */
function Choices<T extends string>({ label, icon, info, value, options, onChange, kind, i }: {
  label: string; icon: ReactNode; info?: string; value: T; options: Option<T>[]; onChange: (v: T) => void
  kind: 'card' | 'row' | 'segment'; i?: number
}) {
  const name = useId()
  const tip = useId()
  const anchor = `--tip-${tip.replace(/[^a-zA-Z0-9]/g, '')}`
  const picked = options.findIndex((o) => o.value === value)
  return (
    <fieldset className={styles.group} style={i === undefined ? undefined : { '--i': i } as CSSProperties}>
      <legend className={styles.legend}>
        <span className={styles.legendIcon}>{icon}</span>
        {label}
        {info && (
          <>
            <button type="button" className={styles.info} popoverTarget={tip} aria-label={`Qué es ${label}`} style={{ anchorName: anchor } as CSSProperties}><IconInfo size={18} /></button>
            <span id={tip} popover="auto" className={styles.tip} style={{ positionAnchor: anchor } as CSSProperties}>{info}</span>
          </>
        )}
      </legend>
      <div className={styles.options} data-kind={kind} style={{ '--n': options.length, '--picked': picked } as CSSProperties}>
        {/* a room can hold a value that is not offered here: then nothing is marked */}
        {kind === 'segment' && picked >= 0 && <span className={styles.thumb} aria-hidden />}
        {options.map((o) => (
          <label key={o.value} className={styles.option} data-kind={kind} data-checked={o.value === value || undefined} data-disabled={o.disabled || undefined}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} disabled={o.disabled} onChange={() => onChange(o.value)} className="visually-hidden" />
            {o.icon && <span className={styles.optIcon}>{o.icon}</span>}
            <span className={styles.optLabel}>{o.label}</span>
            {kind !== 'segment' && <span className={styles.check} aria-hidden><IconCheck size={14} /></span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Emblem() {
  const sheen = useId()
  return (
    <svg className={styles.emblem} viewBox="0 0 120 80" width="84" height="56" aria-hidden>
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
