import { supabase } from '@/shared/supabase/client'
import type { Rules } from '@/features/game/engine/types'

export interface LobbyRoom {
  id: string
  code: string
  mode: '1v1' | '2v2'
  rules: Rules
  created_at: string
  host: { username: string } | null
  room_seats: { count: number }[]
}

const PAGE = 12

export const lobbyService = {
  /** Keyset page of open public rooms, newest first. */
  async listRooms(before?: { created_at: string; id: string }) {
    let q = supabase
      .from('rooms')
      .select('id, code, mode, rules, created_at, host:profiles!rooms_host_id_fkey(username), room_seats(count)')
      .eq('status', 'waiting')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(PAGE)
    if (before) q = q.or(`created_at.lt.${before.created_at},and(created_at.eq.${before.created_at},id.lt.${before.id})`)
    const { data, error } = await q
    if (error) throw error
    const rooms = data as unknown as LobbyRoom[]
    return { rooms, hasMore: rooms.length === PAGE }
  },

  /** The room I'm currently seated in, if any (to offer "volver a tu sala"). */
  async myActiveRoom(userId: string) {
    const { data } = await supabase
      .from('room_seats')
      .select('room_id, rooms!inner(code, status)')
      .eq('user_id', userId)
      .neq('rooms.status', 'finished')
      .limit(1)
      .maybeSingle()
    return (data as unknown as { room_id: string; rooms: { code: string; status: string } } | null) ?? null
  },

  async createRoom(mode: '1v1' | '2v2', visibility: 'public' | 'private', rules: Rules) {
    const { data, error } = await supabase.rpc('create_room', { p_mode: mode, p_visibility: visibility, p_rules: rules })
    if (error) throw error
    return data as string
  },

  async joinRoom(code: string) {
    const { data, error } = await supabase.rpc('join_room', { p_code: code })
    if (error) throw error
    return data as string
  },
}
