/** Cosmetics are pure presentation: a 6-4 is the same tile to the rules engine in any skin. */

export interface TileSkin {
  id: string
  name: string
  face: string
  faceShade: string
  edge: string
  pip: string
  divider: string
  back: string
  backMark: string
  pipShape: 'dot' | 'ring'
}

export interface TableTheme {
  id: string
  name: string
  felt: string
  feltDeep: string
  feltLine: string
  rail: string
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
