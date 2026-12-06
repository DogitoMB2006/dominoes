import type { CSSProperties } from 'react'
import type { PlacementAnimation, PlayerCosmetics, TableTheme, TileSkin } from '../types'
import { classicTileSkin } from '../tile-skins/classic'
import { clubTheme } from '../themes/club'

/**
 * id -> definition. Future cosmetics register a lazy loader here (`() => import('../tile-skins/x')`)
 * so their code and assets only download when someone at the table has them equipped.
 */
type Entry<T> = T | (() => Promise<T>)

const tileSkins: Record<string, Entry<TileSkin>> = { classic: classicTileSkin }
const tableThemes: Record<string, Entry<TableTheme>> = { club: clubTheme }
const placements: Record<string, PlacementAnimation> = {
  classic: { id: 'classic', durationMs: 560, arc: 1.4, spin: 0, landBounce: 0.06 },
}

export const DEFAULT_COSMETICS: PlayerCosmetics = { tileSkin: 'classic', placement: 'classic', soundPack: 'classic' }

const cache = new Map<string, unknown>()

async function resolve<T>(kind: string, table: Record<string, Entry<T>>, id: string, fallback: T): Promise<T> {
  const entry = table[id]
  if (!entry) return fallback
  if (typeof entry !== 'function') return entry
  const key = `${kind}:${id}`
  if (!cache.has(key)) cache.set(key, await (entry as () => Promise<T>)())
  return cache.get(key) as T
}

/** Synchronous lookup: returns the loaded definition or the default while a lazy one loads. */
export function tileSkinSync(id: string | undefined): TileSkin {
  const e = id ? tileSkins[id] : undefined
  if (e && typeof e !== 'function') return e
  return (cache.get(`skin:${id}`) as TileSkin | undefined) ?? classicTileSkin
}

export const loadTileSkin = (id: string) => resolve('skin', tileSkins, id, classicTileSkin)
export const loadTableTheme = (id: string) => resolve('theme', tableThemes, id, clubTheme)

export function tableThemeSync(id: string | undefined): TableTheme {
  const e = id ? tableThemes[id] : undefined
  return e && typeof e !== 'function' ? e : clubTheme
}

export function placementFor(id: string | undefined): PlacementAnimation {
  return (id && placements[id]) || placements.classic!
}

export function cosmeticsFrom(equipped: Record<string, string> | null | undefined): PlayerCosmetics {
  return { ...DEFAULT_COSMETICS, ...(equipped ?? {}) }
}

/** Skins become CSS custom properties; components only read the variables. */
export function tileSkinVars(skin: TileSkin): CSSProperties {
  return {
    '--tile-face': skin.face,
    '--tile-face-shade': skin.faceShade,
    '--tile-edge': skin.edge,
    '--tile-pip': skin.pip,
    '--tile-divider': skin.divider,
    '--tile-back': skin.back,
    '--tile-back-mark': skin.backMark,
  } as CSSProperties
}

export function tableThemeVars(theme: TableTheme): CSSProperties {
  return {
    '--felt': theme.felt,
    '--felt-deep': theme.feltDeep,
    '--felt-line': theme.feltLine,
    '--rail': theme.rail,
  } as CSSProperties
}
