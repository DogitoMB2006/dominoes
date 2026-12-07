// Pip spots on a 40x40 half, standard domino layout.
const SPOTS: Record<number, [number, number][]> = {
  0: [],
  1: [[20, 20]],
  2: [[11, 11], [29, 29]],
  3: [[11, 11], [20, 20], [29, 29]],
  4: [[11, 11], [29, 11], [11, 29], [29, 29]],
  5: [[11, 11], [29, 11], [20, 20], [11, 29], [29, 29]],
  6: [[11, 10], [29, 10], [11, 20], [29, 20], [11, 30], [29, 30]],
}

/** A 44x86 domino drawn with the tile-skin tokens; `sheen` is the id of a highlight gradient in the same SVG. */
export function Domino({ top, bottom, sheen }: { top: number; bottom: number; sheen?: string }) {
  return (
    <>
      <rect x="0" y="2" width="44" height="84" rx="7" fill="var(--tile-edge)" />
      <rect x="0" y="0" width="44" height="84" rx="7" fill="var(--tile-face)" />
      {sheen && <rect x="0" y="0" width="44" height="84" rx="7" fill={`url(#${sheen})`} />}
      <path d="M8 42h28" stroke="var(--tile-divider)" strokeWidth="1.4" strokeLinecap="round" />
      {(SPOTS[top] ?? []).map(([x, y], i) => <circle key={`t${i}`} cx={x + 2} cy={y + 1} r="3.6" fill="var(--tile-pip)" />)}
      {(SPOTS[bottom] ?? []).map(([x, y], i) => <circle key={`b${i}`} cx={x + 2} cy={y + 43} r="3.6" fill="var(--tile-pip)" />)}
    </>
  )
}
