import { supabase } from '@/shared/supabase/client'
import { subscribePrivate } from '@/shared/supabase/realtime'
import type { RoomMode, Rules } from '@/features/game/engine/types'

export interface RoomSeat {
  seat: number
  user_id: string
  ready: boolean
  profile: { username: string; avatar_version: string | null } | null
}

export interface Spectator {
  user_id: string
  profile: { username: string } | null
}

export interface Room {
  id: string
  code: string
  mode: RoomMode
  visibility: 'public' | 'private'
  status: 'waiting' | 'playing' | 'finished'
  rules: Rules
  host_id: string
  current_game_id: string | null
}

type RoomEvent = { type: 'seats' } | { type: 'closed' } | { type: 'removed'; userId: string } | { type: 'started'; gameId: string }

async function rpc(fn: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(fn, args)
  if (error) throw error
}

export const roomService = {
  async load(roomId: string) {
    const [room, seats, spectators] = await Promise.all([
      supabase.from('rooms').select('id, code, mode, visibility, status, rules, host_id, current_game_id').eq('id', roomId).maybeSingle(),
      supabase.from('room_seats').select('seat, user_id, ready, profile:profiles(username, avatar_version)').eq('room_id', roomId).order('seat'),
      supabase.from('room_spectators').select('user_id, profile:profiles(username)').eq('room_id', roomId).order('joined_at'),
    ])
    if (room.error) throw room.error
    if (seats.error) throw seats.error
    if (spectators.error) throw spectators.error
    return { room: room.data as Room | null, seats: seats.data as unknown as RoomSeat[], spectators: spectators.data as unknown as Spectator[] }
  },

  takeSeat: (roomId: string, seat: number) => rpc('take_seat', { p_room: roomId, p_seat: seat }),
  setReady: (roomId: string, ready: boolean) => rpc('set_ready', { p_room: roomId, p_ready: ready }),
  update: (roomId: string, mode: RoomMode, visibility: Room['visibility'], rules: Rules) =>
    rpc('update_room', { p_room: roomId, p_mode: mode, p_visibility: visibility, p_rules: rules }),
  leave: (roomId: string) => rpc('leave_room', { p_room: roomId }),
  disband: (roomId: string) => rpc('disband_room', { p_room: roomId }),
  /** Host only: up to the stands (`watch`) or out of the room. */
  remove: (roomId: string, userId: string, watch: boolean) => rpc('remove_player', { p_room: roomId, p_user: userId, p_watch: watch }),
  async start(roomId: string) {
    const { data, error } = await supabase.rpc('start_match', { p_room: roomId })
    if (error) throw error
    return data as string
  },

  /** Private channel for this room only. Returns the cleanup. */
  subscribe(roomId: string, onEvent: (e: RoomEvent) => void, onSubscribed: () => void) {
    return subscribePrivate<RoomEvent>(`room:${roomId}`, 'room', onEvent, onSubscribed)
  },
}
