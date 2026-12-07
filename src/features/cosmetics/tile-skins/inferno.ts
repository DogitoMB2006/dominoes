import type { TileSkin } from '../types'

// exclusive: only players with a cosmetic_grants row (dogitomb) can see and equip it
export const infernoTileSkin: TileSkin = {
  id: 'inferno',
  name: 'Inferno',
  rarity: 'legendary',
  sort: -10,
  exclusive: true,
  description: 'Fichas en llamas vivas. Exclusiva de dogitomb.',
  face: 'oklch(0.2 0.05 30)',
  faceShade: 'oklch(0.14 0.04 28)',
  edge: 'oklch(0.1 0.03 28)',
  pip: 'oklch(0.9 0.15 85)',
  divider: 'oklch(0.68 0.19 45 / 0.8)',
  back: 'oklch(0.17 0.05 30)',
  backMark: 'oklch(0.78 0.18 55 / 0.75)',
  pipShape: 'dot',
  sheen: 'oklch(1 0.05 60 / 0.08)',
  effect: 'fire',
}
