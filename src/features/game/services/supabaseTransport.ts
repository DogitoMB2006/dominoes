import { supabase } from '@/shared/supabase/client'
import { subscribePrivate } from '@/shared/supabase/realtime'
import type { GameDelta, GameSnapshot } from '../engine/types'
import type { GameTransport } from './gameTransport'

// a request that never answers would leave the table waiting on it for good
const timeout = () => AbortSignal.timeout(10_000)

export const supabaseTransport: GameTransport = {
  async snapshot(gameId) {
    const { data, error } = await supabase.rpc('get_game_snapshot', { p_game: gameId }).abortSignal(timeout())
    if (error) throw error
    return data as GameSnapshot
  },

  async play(gameId, tile, end, expectedVersion) {
    const { data, error } = await supabase.rpc('play_tile', {
      p_game: gameId, p_tile: tile, p_end: end, p_expected_version: expectedVersion,
      // fresh id per attempt; a retried request with the same id is a no-op server-side
      p_action: crypto.randomUUID(),
    }).abortSignal(timeout())
    if (error) throw error
    return data as GameDelta
  },

  async nextHand(gameId, expectedVersion) {
    const { data, error } = await supabase.rpc('next_hand', { p_game: gameId, p_expected_version: expectedVersion }).abortSignal(timeout())
    if (error) throw error
    return data as GameDelta
  },
  async forfeit(gameId) {
    const { data, error } = await supabase.rpc('forfeit_match', { p_game: gameId })
    if (error) throw error
    return data === true
  },
  async expireTurn(gameId) {
    const { error } = await supabase.rpc('expire_turn', { p_game: gameId }).abortSignal(timeout())
    if (error) throw error
  },
  async takeControl(gameId) {
    const { data, error } = await supabase.rpc('take_control', { p_game: gameId }).abortSignal(timeout())
    if (error) throw error
    return data as GameDelta
  },
  async savedResult() {
    const { data, error } = await supabase.from('match_results').select('result').maybeSingle()
    if (error) throw error
    return (data?.result as GameSnapshot | undefined) ?? null
  },
  async clearResult(gameId) {
    const { error } = await supabase.from('match_results').delete().eq('game_id', gameId)
    if (error) throw error
  },
  async stopWatching(roomId) {
    const { error } = await supabase.rpc('leave_room', { p_room: roomId })
    if (error) throw error
  },

  subscribe(gameId, { onDelta, onSubscribed }) {
    return subscribePrivate<GameDelta>(`game:${gameId}`, 'game', onDelta, onSubscribed)
  },
}
