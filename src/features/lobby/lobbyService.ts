import { supabase } from '@/shared/supabase/client'
import type { RoomMode, Rules } from '@/features/game/engine/types'

export interface LobbyRoom {
  id: string
  code: string
  mode: RoomMode
  status: 'waiting' | 'playing'
  rules: Rules
  created_at: string
  host: { username: string } | null
  room_seats: { count: number }[]
}

const PAGE = 12

export const lobbyService = {
  /** Keyset page of public rooms, waiting or being played, newest first; `mode` narrows to one table type. */
  async listRooms(before?: { created_at: string; id: string }, mode?: RoomMode) {
    let q = supabase
      .from('rooms')
      .select('id, code, mode, status, rules, created_at, host:profiles!rooms_host_id_fkey(username), room_seats(count)')
      .in('status', ['waiting', 'playing'])
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(PAGE)
    if (mode) q = q.eq('mode', mode)
    if (before) q = q.or(`created_at.lt.${before.created_at},and(created_at.eq.${before.created_at},id.lt.${before.id})`)
    const { data, error } = await q
    if (error) throw error
    const rooms = data as unknown as LobbyRoom[]
    return { rooms, hasMore: rooms.length === PAGE }
  },

  async myActiveRoom(userId: string) {
    const { data, error } = await supabase
      .from('room_seats')
      .select('room_id, rooms!inner(status)')
      .eq('user_id', userId)
      .neq('rooms.status', 'finished')
      .limit(1)
      .maybeSingle()
    if (error) throw error
    return data?.room_id ?? null
  },

  async createRoom(mode: RoomMode, visibility: 'public' | 'private', rules: Rules) {
    const { data, error } = await supabase.rpc('create_room', { p_mode: mode, p_visibility: visibility, p_rules: rules })
    if (error) throw error
    return data as string
  },

  /** Takes a free seat, or joins as a spectator when the room is full or already playing. */
  async joinRoom(code: string) {
    const { data, error } = await supabase.rpc('join_room', { p_code: code })
    if (error) throw error
    return data as string
  },
}
