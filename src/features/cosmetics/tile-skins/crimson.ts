import type { TileSkin } from '../types'

export const crimsonTileSkin: TileSkin = {
  id: 'crimson',
  name: 'Crimson',
  rarity: 'common',
  sort: 30,
  description: 'Rojo vino con puntos marfil.',
  face: 'oklch(0.38 0.11 18)',
  faceShade: 'oklch(0.32 0.1 18)',
  edge: 'oklch(0.21 0.08 18)',
  pip: 'oklch(0.94 0.03 85)',
  divider: 'oklch(0.72 0.06 30)',
  back: 'oklch(0.26 0.08 18)',
  backMark: 'oklch(0.94 0.03 85 / 0.5)',
  pipShape: 'dot',
  // dark face: a softer highlight, or the top of the tile washes out grey
  sheen: 'oklch(1 0 0 / 0.1)',
}
