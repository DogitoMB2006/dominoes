// 3x3 grid cells (0..8, row-major) lit for each pip value, drawn in a 100x100 half.
const CELLS: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 3, 6, 2, 5, 8],
}
const COORD = [24, 50, 76]

export function pipPoints(value: number): Array<[number, number]> {
  return (CELLS[value] ?? []).map((c) => [COORD[c % 3]!, COORD[Math.floor(c / 3)]!])
}
