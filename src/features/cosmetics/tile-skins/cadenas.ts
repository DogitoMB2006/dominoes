import type { TileSkin } from '../types'

// exclusive: only players with a cosmetic_grants row (dogitomb) can see and equip it
export const cadenasTileSkin: TileSkin = {
  id: 'cadenas',
  name: 'Cadenas',
  rarity: 'legendary',
  sort: -9,
  exclusive: true,
  description: 'Papel gastado, cadenas rojas y miras. Exclusiva de dogitomb.',
  face: 'oklch(0.94 0.03 60)',
  faceShade: 'oklch(0.88 0.045 45)',
  edge: 'oklch(0.42 0.17 25)',
  pip: 'oklch(0.14 0.01 30)',
  divider: 'oklch(0.18 0.01 30)',
  back: 'oklch(0.45 0.18 25)',
  backMark: 'oklch(0.94 0.03 60 / 0.7)',
  pipShape: 'dot',
  sheen: 'oklch(1 0 0 / 0.25)',
  effect: 'chains',
  blankArt: '/skins/cadenas/blank.webp',
  doubleBlankArt: '/skins/cadenas/double-blank.webp',
}
