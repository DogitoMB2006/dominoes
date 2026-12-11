/** Cosmetics are pure presentation: a 6-4 is the same tile to the rules engine in any skin. */

export type Rarity = 'common' | 'uncommon' | 'epic' | 'legendary'

export interface TileSkin {
  id: string
  name: string
  /** one line for the skins picker */
  description: string
  rarity: Rarity
  /** position in the collection, lowest first; leave gaps (0, 10, 20…) to slot new ones in */
  sort?: number
  face: string
  faceShade: string
  edge: string
  pip: string
  divider: string
  back: string
  backMark: string
  pipShape: 'dot' | 'ring'
  /** top highlight over the face; defaults to a bright ivory sheen */
  sheen?: string
  /** animated layer drawn over the face (see Tile.module.css) */
  effect?: 'fire' | 'chains' | 'petals'
  /** pictures for blank halves and the double blank (URL, e.g. /skins/<id>/blank.webp) */
  blankArt?: string
  doubleBlankArt?: string
  /** only players holding a grant in cosmetic_grants see and equip it */
  exclusive?: boolean
}

export interface TableTheme {
  id: string
  name: string
  felt: string
  feltDeep: string
  feltLine: string
  /** wood colour; the grain is drawn over it */
  rail: string
  /** whose turn it is: ring, playable tiles and board ends */
  accent: string
}

export interface PlacementAnimation {
  id: string
  durationMs: number
  /** lift at mid-flight, in tile units */
  arc: number
  /** extra turns while flying (0 = none) */
  spin: number
  landBounce: number
}

export type SoundEvent = 'place' | 'pass' | 'bonus' | 'deal' | 'win' | 'turn'

export interface SoundPack {
  id: string
  /** Each event either synthesizes in place or plays a remote asset (Storage/CDN URL). */
  sounds: Partial<Record<SoundEvent, string | ((ctx: AudioContext, at: number) => void)>>
}

/** What a profile has equipped: ids only, resolved client-side through the registry. */
export interface PlayerCosmetics {
  tileSkin: string
  placement: string
  soundPack: string
}
