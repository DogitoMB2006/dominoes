// Maps RPC exception codes to player-facing Spanish copy.
const messages: Record<string, string> = {
  not_authenticated: 'Tu sesión expiró. Vuelve a entrar.',
  already_in_room: 'Ya estás en otra sala. Sal de ella primero.',
  room_not_found: 'No hay ninguna sala con ese código.',
  room_not_waiting: 'Esa sala ya empezó.',
  room_full: 'La sala está llena.',
  seat_taken: 'Alguien se sentó ahí primero.',
  not_in_room: 'Ya no estás en esta sala.',
  match_in_progress: 'Hay una partida en curso.',
  game_not_found: 'La partida ya se cerró.',
  not_a_player: 'La partida se cerró o no tienes acceso.',
  only_host: 'Solo el anfitrión puede empezar.',
  skin_not_owned: 'Esa skin no es tuya.',
  only_host_edit: 'Solo el anfitrión puede editar la mesa.',
  too_many_players: 'Hay más jugadores sentados de los que caben en ese modo.',
  only_host_disband: 'Solo el anfitrión puede cerrar la mesa.',
  only_host_remove: 'Solo el anfitrión puede quitar jugadores.',
  player_not_away: 'Ese jugador ya volvió a la partida.',
  player_left: 'Ese jugador ya no está en la mesa.',
  room_not_full: 'Faltan jugadores.',
  players_not_ready: 'Todos tienen que estar listos.',
  not_your_turn: 'No es tu turno.',
  illegal_move: 'Esa ficha no entra ahí.',
  must_play_forced_tile: 'La salida es obligatoria con esa ficha.',
  stale_version: 'La mesa cambió; sincronizando.',
  rate_limited: 'Vas muy rápido. Espera un momento.',
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'User already registered': 'Ese correo ya tiene cuenta.',
  'Signups not allowed for this instance': 'El registro de cuentas está cerrado por ahora.',
}

export function errorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String(err.message) : String(err)
  return messages[raw] ?? 'Algo salió mal. Inténtalo otra vez.'
}

export function errorCode(err: unknown): string {
  return typeof err === 'object' && err && 'message' in err ? String(err.message) : ''
}
