import type { Placement } from '../engine/types'

/**
 * Positions every tile of the chain in tile units (short side = 1, long side = 2).
 * The opener sits at the origin; the right branch snakes right then down, the left
 * branch is its point reflection (left then up), so branches can never collide.
 * Doubles stand perpendicular, except on a corner where they stay inline.
 * Adjacent tiles sit GAP apart, at corners too.
 */
export interface LaidTile {
  p: Placement
  /** center, tile units */
  x: number
  y: number
  /** degrees; the tile is drawn horizontally with `first` on its left before rotating */
  rot: number
  first: number
  second: number
}

export interface ChainLayout {
  tiles: LaidTile[]
  minX: number
  maxX: number
  minY: number
  maxY: number
  /** where the next tile would attach on each end (tile units) */
  anchors: { left: { x: number; y: number }; right: { x: number; y: number } } | null
}

interface Branch {
  tile: Placement
  inner: number
  outer: number
}

/** gap between adjacent tiles, tile units */
export const GAP = 0.1

/** Lays one branch tile by tile; each tile's spot is final once added. */
function branchLayer(start: number) {
  const tiles: Omit<LaidTile, 'p'>[] = []
  let x = start
  let y = 0
  let h = 1
  let afterTurn = false
  let turned = false
  /** row limit a perpendicular double was laid with: it reserved room for the next tile */
  let reserved = 0
  const s = {
    tiles,
    /** how far row 1 reaches from the opener's center */
    reach: start,
    next: () => ({ x: x + h * (GAP + 0.5), y }),
    add({ tile, inner, outer }: Branch, limit: number) {
      // the other branch may have grown since the double; the tile after it still gets its room
      const halfWidth = Math.max(limit, reserved)
      reserved = 0
      const double = tile.a === tile.b
      const len = double && !afterTurn ? 1 : 2
      const gap = afterTurn ? 0 : GAP // right after a corner the gap is vertical, already in y
      // a perpendicular double needs room for the tile after it too, or the corner tile would
      // hang off the double's side; turn at the double instead
      const need = double && !afterTurn ? gap + 1 + GAP + 2 : gap + len
      if (!afterTurn && Math.abs(x + h * need) > halfWidth) {
        // corner: stand the tile vertically past the row end, heading down
        tiles.push({ x: x + h * (GAP + 0.5), y: y + 0.5, rot: 90, first: inner, second: outer })
        turned = true
        x += h * (GAP + 1)
        y += 2 + GAP
        h = -h
        afterTurn = true
        return
      }
      x += h * gap
      if (double && !afterTurn) {
        tiles.push({ x: x + h * 0.5, y, rot: 90, first: inner, second: outer })
        reserved = halfWidth
      } else tiles.push({ x: x + (h * len) / 2, y, rot: h > 0 ? 0 : 180, first: inner, second: outer })
      x += h * len
      if (!turned) s.reach = Math.abs(x)
      afterTurn = false
    },
  }
  return s
}

export function layoutChain(board: Placement[], halfWidth: number): ChainLayout {
  const empty: ChainLayout = { tiles: [], minX: -1, maxX: 1, minY: -1, maxY: 1, anchors: null }
  const openerIdx = board.findIndex((p) => p.o === 0)
  const opener = board[openerIdx]
  if (!opener) return empty

  const openerDouble = opener.a === opener.b
  const half = openerDouble ? 0.5 : 1
  const tiles: LaidTile[] = [{ p: opener, x: 0, y: 0, rot: openerDouble ? 90 : 0, first: opener.a, second: opener.b }]

  // right branch: chain order outward, inner pip = a
  const right = board.slice(openerIdx + 1).map((t) => ({ tile: t, inner: t.a, outer: t.b }))
  // left branch: walk outward (reverse), inner pip = b
  const left = board.slice(0, openerIdx).reverse().map((t) => ({ tile: t, inner: t.b, outer: t.a }))

  // A branch may use the room the other leaves (they snake in opposite directions, so they
  // never collide). Tiles are added in play order and each one uses the other branch's reach
  // at the moment it was played: a tile already on the table never moves when the other
  // branch grows later. Each branch keeps at least `floor`, enough for a double and the tile
  // after it, so a greedy branch can never make the other turn right off the opener.
  const floor = Math.min(halfWidth, Math.max(4, halfWidth / 2))
  const limit = (otherReach: number) => Math.max(floor, Math.min(2 * halfWidth - floor, 2 * halfWidth - otherReach))
  const r = branchLayer(half)
  const l = branchLayer(half)
  const sides = new Map<Placement, [Branch, boolean]>()
  right.forEach((b) => sides.set(b.tile, [b, true]))
  left.forEach((b) => sides.set(b.tile, [b, false]))
  for (const p of [...right, ...left].map((b) => b.tile).sort((a, b) => a.o - b.o)) {
    const [b, isRight] = sides.get(p)!
    if (isRight) r.add(b, limit(l.reach))
    else l.add(b, limit(r.reach))
  }
  r.tiles.forEach((t, i) => tiles.push({ ...t, p: right[i]!.tile }))
  l.tiles.forEach((t, i) => tiles.push({ ...t, x: -t.x, y: -t.y, rot: t.rot + 180, p: left[i]!.tile }))

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const t of tiles) {
    const vertical = t.rot % 180 !== 0
    const hw = vertical ? 0.5 : 1
    const hh = vertical ? 1 : 0.5
    minX = Math.min(minX, t.x - hw); maxX = Math.max(maxX, t.x + hw)
    minY = Math.min(minY, t.y - hh); maxY = Math.max(maxY, t.y + hh)
  }
  return {
    tiles,
    minX, maxX, minY, maxY,
    anchors: { right: r.next(), left: { x: -l.next().x, y: -l.next().y } },
  }
}

export interface Row { width: number; half: number }

/**
 * Keeps the row width of a chain in play: only a new board or a new felt width may change it.
 * The felt's height moves during a hand (the hand drops from two rows to one) and must not re-wrap placed tiles.
 */
export function holdRow(prev: Row | null, laid: boolean, width: number, height: number, maxUnit: number, pad: number): Row {
  if (prev && laid && prev.width === width) return prev
  return { width, half: halfWidthFor(width, height, maxUnit, pad) }
}

/**
 * Row half-width in tile units (a branch may borrow the other's unused share). Uses all the room the felt has at full tile size, so a wide
 * board only turns at its real edge; narrow boards keep a minimum row and shrink the tiles.
 */
export function halfWidthFor(width: number, height: number, maxUnit: number, pad: number) {
  const aspect = width / Math.max(height, 1)
  const min = aspect > 1.6 ? 8 : aspect > 1.15 ? 6.5 : aspect > 0.8 ? 5 : 4
  // each branch can reach halfWidth plus a corner tile (1 + GAP) past it, plus padding
  return Math.max(min, (width / maxUnit - 2 * pad - 2 * (1 + GAP)) / 2)
}
