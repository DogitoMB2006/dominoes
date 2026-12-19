/**
 * When each slot of the crate strip passes the marker, in ms, so a tick sound can follow
 * the CSS `cubic-bezier(x1, y1, x2, y2)` roll. Bisects the curve's x for each progress step.
 */
export function spinTicks(slots: number, durationMs: number, [x1, y1, x2, y2]: [number, number, number, number]) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  return Array.from({ length: slots }, (_, i) => {
    const target = (i + 1) / slots
    let lo = 0
    let hi = 1
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2
      if (at(y1, y2, mid) < target) lo = mid
      else hi = mid
    }
    return Math.round(at(x1, x2, (lo + hi) / 2) * durationMs)
  })
}
