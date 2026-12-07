import type { TileSkin } from '../types'

// exclusive: only players with a cosmetic_grants row (frito23) can see and equip it
export const rosaTileSkin: TileSkin = {
  id: 'rosa',
  name: 'Rosa 002',
  rarity: 'legendary',
  sort: -8,
  exclusive: true,
  description: 'Rosa, pétalos y brillos. Exclusiva de frito23.',
  face: 'oklch(0.96 0.02 355)',
  faceShade: 'oklch(0.91 0.04 355)',
  edge: 'oklch(0.62 0.15 355)',
  pip: 'oklch(0.3 0.08 355)',
  divider: 'oklch(0.55 0.15 355)',
  back: 'oklch(0.68 0.15 355)',
  backMark: 'oklch(0.97 0.02 355 / 0.8)',
  pipShape: 'dot',
  sheen: 'oklch(1 0 0 / 0.4)',
  effect: 'petals',
  blankArt: '/skins/rosa/blank.webp',
  doubleBlankArt: '/skins/rosa/double-blank.webp',
}
