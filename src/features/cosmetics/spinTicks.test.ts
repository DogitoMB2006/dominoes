// run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spinTicks } from './spinTicks.ts'

test('linear curve ticks at even steps', () => {
  assert.deepEqual(spinTicks(4, 1000, [0, 0, 1, 1]), [250, 500, 750, 1000])
})

test('ease-out roll ticks fast first and slows down, ending on time', () => {
  const t = spinTicks(20, 3000, [0.32, 0.72, 0, 1])
  assert.equal(t.length, 20)
  assert.equal(t.at(-1), 3000)
  const gaps = t.map((v, i) => v - (t[i - 1] ?? 0))
  assert.ok(gaps[1]! < gaps.at(-1)!, 'later ticks are further apart')
})
