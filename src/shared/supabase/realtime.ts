import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from './client'

/**
 * Listen to one private broadcast topic. Resync on every join because the initial
 * read may predate the subscription. Returns the cleanup.
 */
export function subscribePrivate<T>(topic: string, event: string, onPayload: (p: T) => void, onSubscribed: () => void) {
  let channel: RealtimeChannel | null = null
  let disposed = false
  void supabase.realtime.setAuth().then(() => {
    if (disposed) return
    channel = supabase
      .channel(topic, { config: { private: true } })
      .on('broadcast', { event }, ({ payload }) => onPayload(payload as T))
      .subscribe((status) => {
        if (!disposed && status === 'SUBSCRIBED') onSubscribed()
      })
  })
  return () => {
    disposed = true
    if (channel) void supabase.removeChannel(channel)
  }
}
