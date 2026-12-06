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

function layBranch(branch: Branch[], start: number, halfWidth: number) {
  const out: Omit<LaidTile, 'p'>[] = []
  let x = start
  let y = 0
  let h = 1
  let afterTurn = false
  let turned = false
  let reach = start
  for (const { tile, inner, outer } of branch) {
    const double = tile.a === tile.b
    const len = double && !afterTurn ? 1 : 2
    const gap = afterTurn ? 0 : GAP // right after a corner the gap is vertical, already in y
    // a perpendicular double needs room for the tile after it too, or the corner tile would
    // hang off the double's side; turn at the double instead
    const need = double && !afterTurn ? gap + 1 + GAP + 2 : gap + len
    if (!afterTurn && Math.abs(x + h * need) > halfWidth) {
      // corner: stand the tile vertically past the row end, heading down
      out.push({ x: x + h * (GAP + 0.5), y: y + 0.5, rot: 90, first: inner, second: outer })
      turned = true
      x += h * (GAP + 1)
      y += 2 + GAP
      h = -h
      afterTurn = true
      continue
    }
    x += h * gap
    if (double && !afterTurn) out.push({ x: x + h * 0.5, y, rot: 90, first: inner, second: outer })
    else out.push({ x: x + (h * len) / 2, y, rot: h > 0 ? 0 : 180, first: inner, second: outer })
    x += h * len
    if (!turned) reach = x
    afterTurn = false
  }
  return { tiles: out, next: { x: x + h * (GAP + 0.5), y }, turned, reach }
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

  // each branch gets halfWidth; one that would turn may also use the room the other leaves
  // (branches snake in opposite directions, so they never collide whatever their widths)
  let r = layBranch(right, half, halfWidth)
  let l = layBranch(left, half, halfWidth)
  if (r.turned && !l.turned) r = layBranch(right, half, 2 * halfWidth - l.reach)
  else if (l.turned && !r.turned) l = layBranch(left, half, 2 * halfWidth - r.reach)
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
    anchors: { right: r.next, left: { x: -l.next.x, y: -l.next.y } },
  }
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
