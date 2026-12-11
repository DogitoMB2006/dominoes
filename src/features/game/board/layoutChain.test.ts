// run: npm test (node's built-in runner, types stripped)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Placement } from '../engine/types'
import { GAP, holdRow, layoutChain, type LaidTile } from './layoutChain.ts'

const box = (t: LaidTile) => {
  const v = t.rot % 180 !== 0
  return [t.x - (v ? 0.5 : 1), t.y - (v ? 1 : 0.5), t.x + (v ? 0.5 : 1), t.y + (v ? 1 : 0.5)] as const
}
const eps = 1e-6

// right-branch chain from opener 6-6: each tile's a matches the previous b
function chain(pips: Array<[number, number]>): Placement[] {
  return pips.map(([a, b], o) => ({ t: o, s: 0, a, b, o }))
}

test('tiles never overlap and keep at least GAP apart', () => {
  const fake: Placement[] = Array.from({ length: 28 }, (_, i) => ({ t: i, s: 0, a: i % 7, b: i % 3 === 0 ? i % 7 : (i + 1) % 7, o: i }))
  for (const hw of [4, 5, 6.5, 8, 10]) {
    const boxes = layoutChain(fake, hw).tiles.map(box)
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
      const dx = Math.max(a[0], b[0]) - Math.min(a[2], b[2])
      const dy = Math.max(a[1], b[1]) - Math.min(a[3], b[3])
      assert.ok(dx >= GAP - eps || dy >= GAP - eps, `tiles closer than GAP at halfWidth ${hw}`)
    }))
  }
})

test('a row that fits stays straight: no vertical non-doubles, all on y = 0', () => {
  const board = chain([[6, 6], [6, 4], [4, 4], [4, 0], [0, 3], [3, 1], [1, 1], [1, 2]])
  for (const t of layoutChain(board, 14).tiles) {
    assert.equal(t.y, 0)
    if (t.p.a !== t.p.b) assert.equal(t.rot % 180, 0)
  }
})

test('turns only when the row runs out, and never hangs a corner off a double', () => {
  // the double 1-1 fits at the row end, but the tile after it would not
  const board = chain([[6, 6], [6, 4], [4, 4], [4, 0], [0, 3], [3, 1], [1, 1], [1, 2]])
  const tiles = layoutChain(board, 7.25).tiles // no left branch: the right one borrows up to 2 · 7.25 − 4 = 10.5
  const turned = tiles.filter((t) => t.y !== 0)
  assert.ok(turned.length > 0)
  // the double takes the corner itself (inline), the next tile runs back along the second row
  const dbl = tiles.find((t) => t.p.a === 1 && t.p.b === 1)!
  assert.equal(dbl.rot, 90)
  assert.equal(dbl.y, 0.5)
  const last = tiles.at(-1)!
  assert.equal(last.rot, 180)
  assert.ok(Math.abs(last.y - (dbl.y + 1.5 + GAP)) < eps, 'second row sits GAP under the corner')
  // every tile stays within halfWidth + one corner tile
  for (const t of tiles) assert.ok(box(t)[2] <= 10.5 + 1 + GAP + eps)
})

test('a long branch uses the room a short branch leaves before turning', () => {
  // the screenshot's chain: short left branch, long right branch
  const pips: Array<[number, number]> = [[3, 3], [3, 6], [6, 6], [6, 0], [0, 4], [4, 1], [1, 1], [1, 2]]
  const board = pips.map(([a, b], i) => ({ t: i, s: 0 as const, a, b, o: [3, 1, 0, 2, 4, 5, 6, 7][i]! }))
  const { tiles, minX, maxX } = layoutChain(board, 9.95)
  assert.ok(tiles.every((t) => t.y === 0), 'fits in one row')
  assert.ok(maxX - minX <= 2 * 9.95 + 2 * (1 + GAP))
})

test('a tile already on the table never moves when the chain grows', () => {
  // both branches grow in turns; on a narrow board the left one turns first, and the right
  // one's later growth must not re-wrap it (that slid placed tiles to another row)
  const pips: Array<[number, number]> = [[4, 6], [6, 6], [6, 3], [3, 3], [3, 5], [5, 1], [1, 2], [2, 4], [4, 0], [0, 6], [6, 1], [1, 1], [1, 3]]
  const order = [9, 7, 5, 3, 1, 0, 2, 4, 6, 8, 10, 11, 12]
  const board = pips.map(([a, b], i) => ({ t: i, s: 0 as const, a, b, o: order[i]! }))
  for (const hw of [4, 5, 6.5]) {
    for (let n = 1; n < board.length; n++) {
      const before = layoutChain(board.filter((p) => p.o < n), hw).tiles
      const after = layoutChain(board.filter((p) => p.o <= n), hw).tiles
      for (const t of before) {
        const same = after.find((u) => u.p.t === t.p.t)!
        assert.deepEqual([same.x, same.y, same.rot], [t.x, t.y, t.rot], `tile ${t.p.t} moved at halfWidth ${hw}`)
      }
    }
  }
})

test('a corner never hangs off a double, whichever branch grew first', () => {
  // opener 6-6; the left branch grows first and would take almost all the width, so the
  // right branch's first tile used to turn right off the opener double
  const pips: Array<[number, number]> = [[4, 0], [0, 1], [1, 2], [2, 3], [3, 5], [5, 6], [6, 6], [6, 4], [4, 3]]
  const order = [6, 5, 4, 3, 2, 1, 0, 7, 8]
  const board = pips.map(([a, b], i) => ({ t: i, s: 0 as const, a, b, o: order[i]! }))
  for (const hw of [4, 5, 6.5, 8]) {
    const tiles = layoutChain(board, hw).tiles
    const at = (i: number) => tiles.find((t) => t.p.t === i)!
    for (let i = 0; i + 1 < board.length; i++) {
      assert.ok(!(at(i).rot % 180 && at(i + 1).rot % 180), `tiles ${i} and ${i + 1} both vertical at halfWidth ${hw}`)
    }
  }
})

test('the row keeps its width while a chain is on the table', () => {
  const start = holdRow(null, false, 352, 380, 40, 1.2)
  // the felt grows taller mid-hand: a fresh measure would pick another row width
  const taller = holdRow(start, true, 352, 485, 40, 1.2)
  assert.notEqual(holdRow(null, false, 352, 485, 40, 1.2).half, start.half)
  assert.equal(taller, start)
  // a new hand or a rotated phone measures again
  assert.notEqual(holdRow(start, false, 352, 485, 40, 1.2).half, start.half)
  assert.notEqual(holdRow(start, true, 800, 300, 40, 1.2).half, start.half)
})
