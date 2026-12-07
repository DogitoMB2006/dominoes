import type { TileSkin } from '../types'

export const royalTileSkin: TileSkin = {
  id: 'royal',
  name: 'Royal Blue',
  rarity: 'common',
  sort: 20,
  description: 'Azul medianoche con puntos plateados.',
  face: 'oklch(0.37 0.08 258)',
  faceShade: 'oklch(0.31 0.08 258)',
  edge: 'oklch(0.2 0.06 258)',
  pip: 'oklch(0.95 0.012 250)',
  divider: 'oklch(0.72 0.05 250)',
  back: 'oklch(0.25 0.06 258)',
  backMark: 'oklch(0.9 0.02 250 / 0.5)',
  pipShape: 'dot',
  // dark face: a softer highlight, or the top of the tile washes out grey
  sheen: 'oklch(1 0 0 / 0.1)',
}
