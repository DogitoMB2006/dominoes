import type { CSSProperties } from 'react'
import type { PlacementAnimation, PlayerCosmetics, TableTheme, TileSkin } from '../types'
import { clubTheme } from '../themes/club'

/**
 * Built-in cosmetics by id. Tile skins live in the database catalog instead (see skinStore):
 * only the built-in classic skin ships with the app, as the fallback while others load.
 */
type Entry<T> = T | (() => Promise<T>)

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
    '--tile-sheen': skin.sheen ?? 'oklch(1 0 0 / 0.55)',
    // always set, so a skin never inherits the art of an enclosing one
    '--tile-blank-art': skin.blankArt ? `url("${skin.blankArt}")` : 'none',
    '--tile-double-blank-art': skin.doubleBlankArt ? `url("${skin.doubleBlankArt}")` : 'none',
  } as CSSProperties
}

export function tableThemeVars(theme: TableTheme): CSSProperties {
  return {
    '--felt': theme.felt,
    '--felt-deep': theme.feltDeep,
    '--felt-line': theme.feltLine,
    '--rail': theme.rail,
    '--turn': theme.accent,
  } as CSSProperties
}
