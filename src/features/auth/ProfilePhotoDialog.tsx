import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Avatar } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field } from '@/shared/ui/Field'
import { Tile } from '@/features/game/tiles/Tile'
import { useNavigate } from 'react-router'
import { DEFAULT_COSMETICS, tileSkinVars } from '@/features/cosmetics/registry'
import { useTileSkin } from '@/features/cosmetics/skinStore'
import { saveProfileName, saveProfilePhoto, useSessionStore } from './sessionStore'
import styles from './ProfilePhotoDialog.module.css'

const MAX_FILE_SIZE = 20 * 1024 * 1024
const MAX_PIXELS = 50_000_000
// Shown at 56px at most; 256 covers 3x screens and is ~4x lighter than 512.
const AVATAR_SIZE = 256
const CENTER = { zoom: 1, x: 0.5, y: 0.5 }

interface Props {
  open: boolean
  userId: string
  username: string
  avatarSrc?: string
  onClose: () => void
}

interface Photo {
  url: string
  image: HTMLImageElement
}

function cropArea(photo: Photo, crop: typeof CENTER) {
  const { naturalWidth: width, naturalHeight: height } = photo.image
  const side = Math.min(width, height) / crop.zoom
  return { width, height, side, left: (width - side) * crop.x, top: (height - side) * crop.y }
}

function encodeCrop(photo: Photo, crop: typeof CENTER) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = AVATAR_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas unavailable')
  const { left, top, side } = cropArea(photo, crop)
  context.fillStyle = '#120f0d'
  context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
  context.drawImage(photo.image, left, top, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image encoding failed')), 'image/jpeg', 0.85)
  })
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value))
}

export function ProfilePhotoDialog({ open, userId, username, avatarSrc, onClose }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const selection = useRef(0)
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null)
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [crop, setCrop] = useState(CENTER)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [draftName, setDraftName] = useState<string | null>(null)
  const [nameError, setNameError] = useState('')
  const area = photo && cropArea(photo, crop)
  const name = draftName ?? username
  const nextName = name.trim()
  const nameChanged = nextName !== username

  useEffect(() => () => { selection.current++ }, [])
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

  async function choosePhoto(file: File) {
    const attempt = ++selection.current
    setError('')
    if (file.size > MAX_FILE_SIZE) {
      setLoading(false)
      setError('La foto debe pesar 20 MB o menos.')
      return
    }
    setLoading(true)
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.src = url
    try {
      await image.decode()
      if (attempt !== selection.current) return URL.revokeObjectURL(url)
      if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > MAX_PIXELS) {
        URL.revokeObjectURL(url)
        setError('La foto es demasiado grande. Elige una de menor resolución.')
        return
      }
      setCrop(CENTER)
      setPhoto({ url, image })
    } catch {
      URL.revokeObjectURL(url)
      if (attempt === selection.current) setError('No se pudo abrir la foto. Prueba con JPG, PNG o WebP.')
    } finally {
      if (attempt === selection.current) setLoading(false)
    }
  }

  function close() {
    selection.current++
    drag.current = null
    setPhoto(null)
    setError('')
    setDraftName(null)
    setNameError('')
    setLoading(false)
    onClose()
  }

  function moveCrop(left: number, top: number) {
    if (!area) return
    setCrop({
      ...crop,
      x: area.width > area.side ? clamp(left / (area.width - area.side)) : 0.5,
      y: area.height > area.side ? clamp(top / (area.height - area.side)) : 0.5,
    })
  }

  function onCropKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!area || saving) return
    const step = area.side * (e.shiftKey ? 0.1 : 0.025)
    switch (e.key) {
      case 'ArrowLeft': moveCrop(area.left + step, area.top); break
      case 'ArrowRight': moveCrop(area.left - step, area.top); break
      case 'ArrowUp': moveCrop(area.left, area.top + step); break
      case 'ArrowDown': moveCrop(area.left, area.top - step); break
      default: return
    }
    e.preventDefault()
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if ((!photo && !nameChanged) || loading || saving) return
    if (!/^[A-Za-z0-9_]{3,20}$/.test(nextName)) {
      setNameError('Usa de 3 a 20 letras, números o guiones bajos.')
      return
    }
    setSaving(true)
    setError('')
    setNameError('')
    let savingName = false
    let nameSaved = false
    try {
      const croppedPhoto = photo ? await encodeCrop(photo, crop) : null
      if (nameChanged) {
        savingName = true
        await saveProfileName(userId, nextName)
        savingName = false
        nameSaved = true
        setDraftName(null)
      }
      if (croppedPhoto) await saveProfilePhoto(userId, croppedPhoto)
      close()
    } catch (err) {
      if (err instanceof Error && err.message === 'username_taken') {
        setNameError('Ese nombre ya está en uso.')
      } else {
        setError(savingName ? 'No se pudo guardar el nombre. Inténtalo otra vez.'
          : nameSaved ? 'Nombre guardado. Intenta guardar la foto otra vez.'
          : 'No se pudo guardar la foto. Inténtalo otra vez.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} title="Editar perfil" onClose={close} dismissible={!saving}>
      <form className={styles.form} onSubmit={save} aria-busy={saving || loading}>
        <Field label="Nombre en la mesa" name="username" value={name} error={nameError}
          hint="De 3 a 20 letras, números o guiones bajos." autoComplete="nickname"
          autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={20} disabled={saving} required
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') e.preventDefault()
          }}
          onSelect={(e) => {
            const field = e.currentTarget
            if (field.selectionStart === field.selectionEnd) return
            const caret = field.selectionDirection === 'backward' ? field.selectionStart : field.selectionEnd
            field.setSelectionRange(caret, caret)
          }}
          onChange={(e) => { setDraftName(e.currentTarget.value); setNameError('') }} />
        <div className={styles.identity}>
          <Avatar name={name} src={avatarSrc} size={44} />
          <div>
            <p className={styles.photoLabel}>Foto de perfil</p>
            <p className={styles.detail}>Tu foto será pública y se verá en las mesas.</p>
          </div>
        </div>
        {photo && area && (
          <div className={styles.editor}>
            <div
              className={styles.crop}
              role="group"
              aria-label="Recorte circular. Usa las flechas para mover la foto."
              tabIndex={0}
              onKeyDown={onCropKey}
              onPointerDown={(e) => {
                if (saving || !e.isPrimary || e.button !== 0) return
                e.currentTarget.setPointerCapture(e.pointerId)
                drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, left: area.left, top: area.top }
              }}
              onPointerMove={(e) => {
                const start = drag.current
                if (saving || start?.id !== e.pointerId) return
                const scale = area.side / e.currentTarget.getBoundingClientRect().width
                moveCrop(start.left - (e.clientX - start.x) * scale, start.top - (e.clientY - start.y) * scale)
              }}
              onLostPointerCapture={() => { drag.current = null }}
            >
              <img
                src={photo.url}
                alt=""
                draggable={false}
                style={{
                  width: `${area.width / area.side * 100}%`,
                  height: `${area.height / area.side * 100}%`,
                  left: `${-area.left / area.side * 100}%`,
                  top: `${-area.top / area.side * 100}%`,
                }}
              />
            </div>
            <p className={styles.detail}>Arrastra la foto para encuadrarla.</p>
            <label className={styles.zoom}>
              Acercar
              <input type="range" min={1} max={3} step={0.05} value={crop.zoom} disabled={saving}
                onChange={(e) => setCrop({ ...crop, zoom: e.currentTarget.valueAsNumber })} />
            </label>
          </div>
        )}
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => {
          const file = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (file) void choosePhoto(file)
        }} />
        {loading && <p className={styles.detail} role="status">Abriendo foto…</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button type="button" variant="quiet" disabled={saving} onClick={() => input.current?.click()}>
            {photo || avatarSrc ? 'Elegir otra foto' : 'Elegir foto'}
          </Button>
          <Button type="submit" disabled={(!photo && !nameChanged) || loading} loading={saving}>Guardar cambios</Button>
        </div>
      </form>
      <TileSkinLink onOpen={close} />
    </Dialog>
  )
}

/** Entry to the skins screen: shows what is equipped now. */
function TileSkinLink({ onOpen }: { onOpen: () => void }) {
  const navigate = useNavigate()
  const skin = useTileSkin(useSessionStore((s) => s.profile?.equipped?.tileSkin) ?? DEFAULT_COSMETICS.tileSkin)
  return (
    <button type="button" className={styles.skinLink} onClick={() => { onOpen(); navigate('/fichas', { viewTransition: true }) }}>
      <span className={styles.skinPreview} style={tileSkinVars(skin)}>
        <Tile a={6} b={1} pipShape={skin.pipShape} effect={skin.effect} className={styles.skinTile} />
        <Tile a={5} b={3} pipShape={skin.pipShape} effect={skin.effect} className={styles.skinTile} />
      </span>
      <span className={styles.skinText}>
        <span className={styles.skinName}>Skins de fichas</span>
        <span className={styles.skinDesc}>Equipada: {skin.name}</span>
      </span>
      <span className={styles.skinState}>Ver colección</span>
    </button>
  )
}
