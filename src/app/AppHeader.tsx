import { useState } from 'react'
import { Link, NavLink, useMatch } from 'react-router'
import { useSessionStore } from '@/features/auth/sessionStore'
import { authService } from '@/features/auth/authService'
import { ProfilePhotoDialog } from '@/features/auth/ProfilePhotoDialog'
import { Avatar } from '@/shared/ui/Avatar'
import { IconChevron, IconCoins, IconLogout, IconPlay, IconSliders, IconBrush, IconUser } from '@/shared/ui/icons'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { PrefsMenu } from './PrefsMenu'
import styles from './AppHeader.module.css'

export function AppHeader() {
  // a room is part of "Jugar"
  const inRoom = !!useMatch('/sala/:roomId')
  const profile = useSessionStore((s) => s.profile)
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
        <button type="button" className={`${styles.tab} ${styles.prefsTab}`} popoverTarget="prefs-menu">
          <IconSliders /><span>Ajustes</span>
        </button>
      </nav>
      <PrefsMenu external />

      <div className={styles.right}>
        {profile && (<>
          {/* shortcut: fixed at 0 because coins do not exist yet, read the balance from the profile when they do */}
          <span className={styles.coins} role="img" aria-label="0 monedas, disponibles próximamente" title="Monedas: próximamente"><IconCoins size={18} />0</span>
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
