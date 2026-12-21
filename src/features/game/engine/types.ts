/** Tile code: hi*10 + lo with hi >= lo (6-4 = 64). Same encoding as the database. */
export type TileCode = number
export type End = 'left' | 'right'
export type RoomMode = '1v1' | '2v2' | '1v1v1'
export type Seat = number

export interface Placement {
  t: TileCode
  /** seat that played it (drives whose cosmetics render it) */
  s: Seat
  /** pips as shown left -> right in chain order */
  a: number
  b: number
  /** play order within the hand; 0 = opener */
  o: number
}

export interface Rules {
  target: number
  tranca: 'individual' | 'team'
  capicua: number
  paseCorrido: number
}

export interface HandResult {
  k: 'hand_end'
  reason: 'domino' | 'tranca' | 'target' | 'forfeit'
  forfeitedSeat?: Seat
  /** side that scored: the pair in 2v2, the seat otherwise */
  winnerTeam: number | null
  winnerSeat: Seat | null
  points: number
  capicua: boolean
  bonus: number
  hands: TileCode[][]
  sums: number[]
  matchOver: boolean
  /** coins each seat earned when the match ended, indexed by seat */
  coins?: number[]
}

export type GameEvent =
  | { k: 'play'; seat: Seat; t: TileCode; end: End; a: number; b: number; o: number }
  | { k: 'pass'; seat: Seat }
  | { k: 'pase_corrido'; seat: Seat; bonus: number }
  | { k: 'deal' }
  | HandResult

export type GameStatus = 'playing' | 'hand_over' | 'finished'

/** Small change broadcast after every official action. */
export interface GameDelta {
  v: number
  ev: GameEvent[]
  turn: Seat | null
  counts: number[]
  /** one per side: 2 pairs in 2v2, one per player otherwise */
  scores: number[]
  status: GameStatus
  ends: [number | null, number | null]
  duplicate?: boolean
  /** milliseconds left for this turn, or until the next hand deals itself */
  left: number | null
  /** seats the server is playing for */
  away: Seat[]
}

export interface SeatInfo {
  seat: Seat
  userId: string
  username: string
  equipped: Record<string, string>
  avatarVersion?: string | null
  /** the host took them out; the server finishes the match for that seat */
  gone?: boolean
}

export interface GameSnapshot {
  id: string
  v: number
  status: GameStatus
  handNo: number
  players: 2 | 3 | 4
  rules: Rules
  board: Placement[]
  ends: [number | null, number | null]
  turn: Seat | null
  forcedTile: TileCode | null
  counts: number[]
  scores: number[]
  winnerTeam: number | null
  lastHand: HandResult | null
  left: number | null
  away: Seat[]
  /** null while spectating */
  mySeat: Seat | null
  myTiles: TileCode[]
  room: { id: string; code: string; mode: RoomMode; themeId: string; hostId: string }
  seats: SeatInfo[]
}
