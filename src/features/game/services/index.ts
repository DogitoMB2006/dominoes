import { supabaseTransport } from './supabaseTransport'
import type { GameTransport } from './gameTransport'

export const gameTransport: GameTransport = supabaseTransport
