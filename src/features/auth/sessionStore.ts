import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/shared/supabase/client'
import { uploadAvatar } from '@/shared/supabase/profileAvatars'

interface Profile {
  id: string
  username: string
  equipped: Record<string, string>
  avatar_version: string | null
}

interface SessionState {
  ready: boolean
  session: Session | null
  profile: Profile | null
}

export const useSessionStore = create<SessionState>(() => ({ ready: false, session: null, profile: null }))

async function loadProfile(userId: string) {
  const { data, error } = await supabase.from('profiles').select('id, username, equipped, avatar_version').eq('id', userId).maybeSingle()
  if (!error && useSessionStore.getState().session?.user.id === userId) {
    useSessionStore.setState({ profile: (data as Profile | null) ?? null })
    return true
  }
  return false
}

export async function saveProfilePhoto(userId: string, photo: Blob) {
  if (useSessionStore.getState().session?.user.id !== userId) throw new Error('not_authenticated')
  await uploadAvatar(userId, photo)
  if (await loadProfile(userId).catch(() => false)) return
  // Show the successful upload even if the follow-up read fails.
  useSessionStore.setState(({ profile, session }) => session?.user.id === userId && profile?.id === userId
    ? { profile: { ...profile, avatar_version: crypto.randomUUID() } }
    : {})
}

export async function saveProfileName(userId: string, username: string) {
  if (useSessionStore.getState().session?.user.id !== userId) throw new Error('not_authenticated')
  const { data, error } = await supabase.from('profiles').update({ username }).eq('id', userId).select('username').single()
  if (error) {
    if (error.code === '23505') throw new Error('username_taken')
    throw error
  }
  useSessionStore.setState(({ profile, session }) => session?.user.id === userId && profile?.id === userId
    ? { profile: { ...profile, username: data.username } }
    : {})
}

export async function equipTileSkin(skin: string) {
  const { data, error } = await supabase.rpc('equip_tile_skin', { p_skin: skin })
  if (error) throw error
  useSessionStore.setState(({ profile }) => profile ? { profile: { ...profile, equipped: data as Record<string, string> } } : {})
}

// One listener for the app lifetime; INITIAL_SESSION covers the first load.
supabase.auth.onAuthStateChange((_event, session) => {
  const prev = useSessionStore.getState().session
  const changedUser = session?.user.id !== prev?.user.id
  useSessionStore.setState({ session, ready: true, ...(changedUser ? { profile: null } : {}) })
  // deferred: awaiting supabase inside this callback can deadlock the auth lock
  if (session && changedUser) setTimeout(() => void loadProfile(session.user.id), 0)
})

export const useUserId = () => useSessionStore((s) => s.session?.user.id ?? null)
