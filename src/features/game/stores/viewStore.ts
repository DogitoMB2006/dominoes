import { create } from 'zustand'
import type { End, Seat, TileCode } from '../engine/types'

/** Purely visual, local state. Never sent anywhere. */
interface ViewState {
  /** turn as shown, lags the authoritative turn while passes play out */
  displayTurn: Seat | null
  /** bumps per seat each time that seat passes, to replay the chip */
  passNonce: Record<number, number>
  floats: Array<{ id: number; seat: Seat; text: string }>
  summaryVisible: boolean
  boardMood: 'normal' | 'tranca' | 'capicua' | 'win'
  endChoice: { tile: TileCode; ends: End[] } | null
  inFlight: TileCode | null
}

const initial: ViewState = {
  displayTurn: null,
  passNonce: {},
  floats: [],
  summaryVisible: false,
  boardMood: 'normal',
  endChoice: null,
  inFlight: null,
}

export const useViewStore = create<ViewState>(() => initial)

export const resetView = () => useViewStore.setState(initial)

/** Screen rects of tiles leaving my hand, read once by the board to fly them in. */
const origins = new Map<TileCode, DOMRect>()
export const rememberOrigin = (t: TileCode, r: DOMRect) => origins.set(t, r)
export function takeOrigin(t: TileCode) {
  const r = origins.get(t)
  origins.delete(t)
  return r
}

let floatId = 1
export function pushFloat(seat: Seat, text: string) {
  const id = floatId++
  useViewStore.setState((s) => ({ floats: [...s.floats, { id, seat, text }] }))
  setTimeout(() => useViewStore.setState((s) => ({ floats: s.floats.filter((f) => f.id !== id) })), 1800)
}
