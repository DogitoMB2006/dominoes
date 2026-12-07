import type { TileSkin } from '../types'

export const obsidianTileSkin: TileSkin = {
  id: 'obsidian',
  name: 'Obsidian',
  rarity: 'common',
  sort: 10,
  description: 'Negro carbón con puntos dorados.',
  face: 'oklch(0.27 0.005 60)',
  faceShade: 'oklch(0.21 0.005 60)',
  edge: 'oklch(0.12 0.005 60)',
  pip: 'oklch(0.82 0.12 82)',
  divider: 'oklch(0.62 0.08 78)',
  back: 'oklch(0.18 0.008 60)',
  backMark: 'oklch(0.79 0.12 80 / 0.55)',
  pipShape: 'dot',
  // dark face: a softer highlight, or the top of the tile washes out grey
  sheen: 'oklch(1 0 0 / 0.1)',
}
