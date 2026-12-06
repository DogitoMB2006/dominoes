import { useState } from 'react'
import { Link } from 'react-router'
import { useSessionStore } from '@/features/auth/sessionStore'
import { authService } from '@/features/auth/authService'
import { ProfilePhotoDialog } from '@/features/auth/ProfilePhotoDialog'
import { Avatar } from '@/shared/ui/Avatar'
import { avatarUrl } from '@/shared/supabase/profileAvatars'
import { PrefsMenu } from './PrefsMenu'
import styles from './AppHeader.module.css'

export function AppHeader({ children }: { children?: React.ReactNode }) {
  const profile = useSessionStore((s) => s.profile)
  const [editingProfile, setEditingProfile] = useState(false)
  const avatarSrc = avatarUrl(profile?.id, profile?.avatar_version)
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand} viewTransition>
        <BrandMark />
        <span>Capicúa</span>
      </Link>
      <div className={styles.middle}>{children}</div>
      <div className={styles.right}>
        <PrefsMenu />
        {profile && (
          <button type="button" className={styles.profile} aria-label={`Editar perfil de ${profile.username}`}
            aria-haspopup="dialog" onClick={() => setEditingProfile(true)}>
            <Avatar name={profile.username} src={avatarSrc} size={28} />
            <span className={styles.user}>{profile.username}</span>
          </button>
        )}
        <button type="button" className={styles.signout} onClick={() => void authService.signOut()}>Salir</button>
      </div>
      {profile && (
        <ProfilePhotoDialog open={editingProfile} userId={profile.id} username={profile.username}
          avatarSrc={avatarSrc} onClose={() => setEditingProfile(false)} />
      )}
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
