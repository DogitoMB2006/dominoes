import { useEffect } from 'react'
import { create } from 'zustand'
import type { TileSkin } from './types'
import { classicTileSkin } from './tile-skins/classic'
import { cosmeticsService } from './cosmeticsService'

/**
 * Skins loaded so far, by id. Only what is on screen is ever fetched (the players at a table,
 * the page of the collection being viewed), so the catalog can grow without the app growing.
 * Unknown or still-loading ids draw as the built-in classic skin.
 */
export const useSkinStore = create<{ skins: Record<string, TileSkin> }>(() => ({
  skins: { [classicTileSkin.id]: classicTileSkin },
}))

const pending = new Set<string>()

export function cacheSkins(list: TileSkin[]) {
  if (list.length) useSkinStore.setState(({ skins }) => ({ skins: { ...skins, ...Object.fromEntries(list.map((s) => [s.id, s])) } }))
}

/** Fetches the ids not loaded yet, in one request; safe to call from many components at once. */
export async function ensureTileSkins(ids: Array<string | undefined>) {
  const { skins } = useSkinStore.getState()
  const missing = [...new Set(ids)].filter((id): id is string => !!id && !skins[id] && !pending.has(id))
  if (!missing.length) return
  missing.forEach((id) => pending.add(id))
  try {
    cacheSkins(await cosmeticsService.tileSkinsById(missing))
  } catch {
    // keep drawing the classic skin; the next ensure retries
  } finally {
    missing.forEach((id) => pending.delete(id))
  }
}

export function useTileSkin(id: string | undefined): TileSkin {
  const skin = useSkinStore((s) => (id ? s.skins[id] : undefined))
  useEffect(() => { if (id && !skin) void ensureTileSkins([id]) }, [id, skin])
  return skin ?? classicTileSkin
}
