import { useEffect, useState } from 'react'
import { cosmeticsService } from '@/features/cosmetics/cosmeticsService'
import { Link, NavLink, useMatch } from 'react-router'
import { useSessionStore } from '@/features/auth/sessionStore'
import { authService } from '@/features/auth/authService'
import { ProfilePhotoDialog } from '@/features/auth/ProfilePhotoDialog'
import { Avatar } from '@/shared/ui/Avatar'
import { IconChevron, IconCoins, IconLogout, IconPlay, IconSliders, IconBrush, IconStore, IconUser } from '@/shared/ui/icons'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { useCountUp } from '@/features/game/hooks/useCountUp'
import { PrefsMenu } from './PrefsMenu'
import styles from './AppHeader.module.css'

export function AppHeader({ coins }: { coins?: number } = {}) {
  // a room is part of "Jugar"
  const inRoom = !!useMatch('/sala/:roomId')
  const profile = useSessionStore((s) => s.profile)
  const [balance, setBalance] = useState<number>()
  const userId = profile?.id
  useEffect(() => {
    if (!userId || coins !== undefined) return
    let active = true
    setBalance(undefined)
    void cosmeticsService.balance(userId).then(value => {
      if (active) setBalance(value)
    }).catch(() => {})
    return () => { active = false }
  }, [userId, coins])
  const amount = coins ?? balance
  const [editingProfile, setEditingProfile] = useState(false)
  const avatarSrc = avatarUrl(profile?.id, profile?.avatar_version)
  const tab = ({ isActive }: { isActive: boolean }) => (isActive ? `${styles.tab} ${styles.active}` : styles.tab)

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand} viewTransition>
        <BrandMark />
        <span>Capicúa</span>
      </Link>

      <nav className={styles.nav} aria-label="Principal">
        <NavLink to="/" end className={({ isActive }) => tab({ isActive: isActive || inRoom })} viewTransition>
          {({ isActive }) => <>{(isActive || inRoom) && <span className={styles.pill} />}<IconPlay /><span>Jugar</span></>}
        </NavLink>
        <button type="button" className={styles.tab} onClick={() => setEditingProfile(true)} aria-haspopup="dialog" disabled={!profile}>
          <IconUser /><span>Perfil</span>
        </button>
        <NavLink to="/fichas" className={tab} viewTransition>
          {({ isActive }) => <>{isActive && <span className={styles.pill} />}<IconBrush /><span>Cosméticos</span></>}
        </NavLink>
        <NavLink to="/tienda" className={tab} viewTransition>
          {({ isActive }) => <>{isActive && <span className={styles.pill} />}<IconStore /><span>Tienda</span></>}
        </NavLink>
        <button type="button" className={`${styles.tab} ${styles.prefsTab}`} popoverTarget="prefs-menu">
          <IconSliders /><span>Ajustes</span>
        </button>
      </nav>
      <PrefsMenu external />

      <div className={styles.right}>
        {profile && (<>
          {amount !== undefined && <Coins amount={amount} />}
          <button type="button" className={styles.userBtn} popoverTarget="user-menu" aria-label={`Menú de ${profile.username}`}>
            <Avatar name={profile.username} src={avatarSrc} size={30} />
            <span className={styles.user}>{profile.username}</span>
            <span className={styles.chev}><IconChevron size={16} /></span>
          </button>
          <div id="user-menu" popover="auto" className={styles.menu}>
            <div className={styles.menuHead}>
              <Avatar name={profile.username} src={avatarSrc} size={36} />
              <span className={styles.menuName}>{profile.username}</span>
            </div>
            <button type="button" className={styles.menuItem} popoverTarget="user-menu" popoverTargetAction="hide" onClick={() => setEditingProfile(true)}>
              <IconUser size={18} />Editar perfil
            </button>
            <Link to="/fichas" className={styles.menuItem} viewTransition>
              <IconBrush size={18} />Mis fichas
            </Link>
            <hr className={styles.sep} />
            <button type="button" className={`${styles.menuItem} ${styles.signout}`} onClick={() => void authService.signOut()}>
              <IconLogout size={18} />Cerrar sesión
            </button>
          </div>
          <ProfilePhotoDialog open={editingProfile} userId={profile.id} username={profile.username}
            avatarSrc={avatarSrc} onClose={() => setEditingProfile(false)} />
        </>)}
      </div>
    </header>
  )
}

/** Counts to the new balance; the key replays a bump, red when coins were spent. */
function Coins({ amount }: { amount: number }) {
  const shown = useCountUp(amount, 700)
  const [last, setLast] = useState(amount)
  const [bump, setBump] = useState<{ n: number; dir: string }>({ n: 0, dir: '' })
  if (amount !== last) {
    setBump(b => ({ n: b.n + 1, dir: amount < last ? 'down' : 'up' }))
    setLast(amount)
  }
  return (
    <span className={styles.coins} aria-label={`${amount} monedas`}>
      <IconCoins size={18} />
      <span key={bump.n} className={styles.coinValue} data-bump={bump.dir || undefined}>{shown.toLocaleString('es-DO')}</span>
    </span>
  )
}

export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size * 0.6} height={size} viewBox="0 0 12 20" aria-hidden>
      <rect x="0.5" y="0.5" width="11" height="19" rx="2" fill="var(--tile-face)" />
      <path d="M2.5 10h7" stroke="var(--tile-divider)" strokeWidth="0.8" />
      <circle cx="6" cy="5.2" r="1.3" fill="var(--tile-pip)" />
      <circle cx="3.8" cy="12.8" r="1" fill="var(--tile-pip)" />
      <circle cx="8.2" cy="17" r="1" fill="var(--tile-pip)" />
    </svg>
  )
}
