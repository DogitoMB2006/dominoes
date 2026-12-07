import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { Field } from '@/shared/ui/Field'
import { errorMessage } from '@/shared/supabase/errors'
import { BrandMark } from '@/app/AppHeader'
import { Tile } from '@/features/game/tiles/Tile'
import { authService } from './authService'
import { useSessionStore } from './sessionStore'
import styles from './AuthPage.module.css'

type Mode = 'signin' | 'signup'

// A short chain that drops onto the felt when the page opens.
const HERO_TILES: Array<{ a: number; b: number; x: number; y: number; r: number }> = [
  { a: 6, b: 6, x: 14, y: 30, r: -6 },
  { a: 6, b: 4, x: 36, y: 16, r: 8 },
  { a: 4, b: 1, x: 56, y: 38, r: -3 },
  { a: 1, b: 1, x: 74, y: 22, r: 12 },
]

export function AuthPage() {
  const signedIn = useSessionStore((s) => !!s.session)
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [mode, setMode] = useState<Mode>('signin')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  if (signedIn) return <Navigate to={from} replace />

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
        navigate(from, { replace: true, viewTransition: true })
      } else {
        const { needsConfirmation } = await authService.signUp(email, password, String(form.get('username')).trim())
        if (needsConfirmation) {
          setNotice('Te enviamos un correo para confirmar la cuenta. Ábrelo y vuelve a entrar.')
          setMode('signin')
        }
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-hidden>
        <div className={styles.felt}>
          {HERO_TILES.map((t, i) => (
            <div
              key={i}
              className={styles.heroTile}
              style={{ left: `${t.x}%`, top: `${t.y}%`, '--r': `${t.r}deg`, '--i': i } as React.CSSProperties}
            >
              <Tile a={t.a} b={t.b} />
            </div>
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.brand}>
          <BrandMark size={30} />
          <h1 className={styles.title}>Capicúa</h1>
        </div>
        <p className={styles.lede}>Dominó dominicano en línea. Mesa de dos, de tres, o de cuatro por parejas, a 200 puntos.</p>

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
          {mode === 'signup' && (
            <div className={styles.reveal}>
              <Field label="Apodo en la mesa" name="username" autoComplete="nickname" required minLength={3} maxLength={20} placeholder="ElTrancador" hint="Lo verán los demás jugadores." />
            </div>
          )}
          <Field label="Correo" name="email" type="email" autoComplete="email" required placeholder="tu@correo.com" />
          <Field
            label="Contraseña"
            name="password"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            required
            minLength={mode === 'signup' ? 8 : undefined}
            hint={mode === 'signup' ? 'Mínimo 8 caracteres.' : undefined}
          />
          {error && <p className={styles.error} role="alert">{error}</p>}
          {notice && <p className={styles.notice} role="status">{notice}</p>}
          <Button type="submit" size="lg" loading={busy}>
            {mode === 'signin' ? 'Entrar a la mesa' : 'Crear cuenta'}
          </Button>
        </form>
      </section>
    </main>
  )
}
