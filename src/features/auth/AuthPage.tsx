import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { IconEye, IconEyeOff } from '@/shared/ui/icons'
import { errorMessage } from '@/shared/supabase/errors'
import { BrandMark } from '@/app/AppHeader'
import { Tile } from '@/features/game/tiles/Tile'
import salon from '@/features/rooms/salon.webp'
import { motionReduced } from '@/shared/prefs/prefsStore'
import { authService } from './authService'
import { useSessionStore } from './sessionStore'
import styles from './AuthPage.module.css'

type Mode = 'signin' | 'signup'

// Each chain reads the same from both ends: a capicúa. Switching tabs flips one into the other.
const CHAINS: Record<Mode, Array<[number, number]>> = {
  signin: [[6, 4], [4, 1], [1, 1], [1, 4], [4, 6]],
  signup: [[5, 2], [2, 3], [3, 3], [3, 2], [2, 5]],
}
const MODES: Mode[] = ['signin', 'signup']
// how long the view moves toward the table; matches .scene in the CSS
const APPROACH_MS = 600

export function AuthPage() {
  const signedIn = useSessionStore((s) => !!s.session)
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [mode, setMode] = useState<Mode>('signin')
  const signup = mode === 'signup'
  const [showPassword, setShowPassword] = useState(false)
  const [lit, setLit] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // busy stays on after a successful login, so the session arriving mid-submit means "walk to the table"
  const leaving = signedIn && busy
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => void navigate(from, { replace: true, viewTransition: true }), motionReduced() ? 0 : APPROACH_MS)
    return () => clearTimeout(timer)
  }, [leaving, from, navigate])

  if (signedIn && !busy) return <Navigate to={from} replace />

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    setError(null)
    setNotice(null)
    if (mode === 'signup') {
      const username = String(form.get('username')).trim()
      if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return setError('El apodo usa de 3 a 20 letras, números o _.')
      if (password.length < 8) return setError('La contraseña necesita al menos 8 caracteres.')
    }
    setBusy(true)
    try {
      if (mode === 'signin') {
        await authService.signIn(email, password)
      } else {
        const { needsConfirmation } = await authService.signUp(email, password, String(form.get('username')).trim())
        if (needsConfirmation) {
          setNotice('Te enviamos un correo para confirmar la cuenta. Ábrelo y vuelve a entrar.')
          setMode('signin')
          setBusy(false)
        }
      }
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <main className={styles.page} data-leaving={leaving || undefined}>
      <div className={styles.hero} aria-hidden>
        <div className={styles.scene} data-lit={lit || undefined}>
          <div className={styles.salon}>
            <img src={salon} alt="" width={1672} height={941} fetchPriority="high" onLoad={() => setLit(true)} onError={() => setLit(true)} />
            <span className={styles.plainFelt} style={{ backgroundImage: `url(${salon})` }} />
          </div>
          <div className={styles.chain}>
            {CHAINS.signin.map(([a, b], i) => (
              <div key={i} className={styles.slot} data-double={a === b || undefined} style={{ '--i': i, '--from-center': Math.abs(i - 2) } as CSSProperties}>
                {MODES.map((m) => {
                  const [first, second] = CHAINS[m][i]!
                  return (
                    <div key={m} className={styles.face} data-shown={m === mode || undefined}>
                      <Tile className={styles.tile} a={first} b={second} orientation={a === b ? 'vertical' : 'horizontal'} />
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className={styles.panel}>
        <header className={styles.brand}>
          <h1 className={styles.title}><BrandMark size={34} />Capicúa</h1>
          <p className={styles.lede}>Dominó dominicano en línea</p>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="Acceso">
          <button type="button" role="tab" aria-selected={mode === 'signin'} onClick={() => { setMode('signin'); setError(null) }}>
            Entrar
          </button>
          <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => { setMode('signup'); setError(null) }}>
            Crear cuenta
          </button>
          <span className={styles.tabIndicator} data-mode={mode} aria-hidden />
        </div>

        <form className={styles.form} onSubmit={submit} noValidate={false}>
          <div className={styles.reveal} data-open={signup || undefined} inert={!signup}>
            {/* disabled while hidden: keeps it out of validation and autofill */}
            <div>
              <Field label="Apodo en la mesa" name="username" autoComplete="nickname" required disabled={!signup} minLength={3} maxLength={20} placeholder="ElTrancador" />
            </div>
          </div>
          <Field label="Correo" name="email" type="email" autoComplete="email" required placeholder="tu@correo.com" />
          <Field
            label="Contraseña"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={signup ? 'new-password' : 'current-password'}
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={signup ? 8 : undefined}
            aria-describedby={signup ? 'password-hint' : undefined}
            trailing={
              <button type="button" className={styles.eye} aria-label="Mostrar contraseña" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <IconEyeOff /> : <IconEye />}
              </button>
            }
          />
          <div className={styles.reveal} data-open={signup || undefined} inert={!signup}>
            <p id="password-hint" className={styles.hint}>Mínimo 8 caracteres.</p>
          </div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          <Button type="submit" size="lg" loading={busy} className={styles.submit}>
            {mode === 'signin' ? 'Entrar a la mesa' : 'Crear cuenta'}
          </Button>
        </form>
      </section>
    </main>
  )
}
