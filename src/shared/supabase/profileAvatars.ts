import { supabase } from './client'

const avatars = supabase.storage.from('avatars')

function pathFor(userId: string) {
  return `${userId}/avatar.jpg`
}

export function avatarUrl(userId: string | undefined, version: string | null | undefined) {
  if (!userId || !version) return undefined
  const { data: { publicUrl } } = avatars.getPublicUrl(pathFor(userId))
  return `${publicUrl}?cacheNonce=${encodeURIComponent(version)}`
}

export async function uploadAvatar(userId: string, photo: Blob) {
  const { error } = await avatars.upload(pathFor(userId), photo, {
    upsert: true,
    contentType: 'image/jpeg',
    // The URL carries a version nonce that changes on every upload, so a cached copy never goes stale.
    cacheControl: '31536000',
  })
  if (error) throw error
}
