import { supabase } from '@/shared/supabase/client'
import type { Rarity, TileSkin } from './types'

/** Catalog rows live in `public.cosmetics`; a tile skin's colors sit in `data`. */
interface CosmeticRow {
  id: string
  name: string
  description: string
  rarity: Rarity
  sort: number
  data: Omit<TileSkin, 'id' | 'name' | 'description' | 'rarity'>
}

const COLUMNS = 'id, name, description, rarity, sort, data'
export const SKIN_PAGE = 24

const toSkin = (r: CosmeticRow): TileSkin & { sort: number } =>
  ({ ...r.data, id: r.id, name: r.name, description: r.description, rarity: r.rarity, sort: r.sort })

export type CatalogSkin = ReturnType<typeof toSkin>

export type Offer = TileSkin & { price: number | null; owned: boolean; weight: number }
export interface Shop {
  coins: number
  crates: number
  cratePrice: number
  revision: number
  items: Offer[]
  reward: string | null
  reset: string
  now: string
  slots: string[]
}
export type ShopAction = 'visit' | 'buy' | 'crate' | 'open'

export const cosmeticsService = {
  async balance(userId: string) {
    const { data, error } = await supabase.from('shop_wallets').select('coins').eq('user_id', userId).maybeSingle()
    if (error) throw error
    return data?.coins as number | undefined
  },

  async shop(action: ShopAction, revision?: number, skin?: string) {
    const { data, error } = await supabase.rpc('skin_shop', {
      p_action: action, p_revision: revision, p_skin: skin,
    })
    if (error) throw error
    return data as Shop
  },

  /** Only the ids asked for: a table needs the skins of its four players, not the catalog. */
  async tileSkinsById(ids: string[]) {
    const { data, error } = await supabase.from('cosmetics').select(COLUMNS).eq('kind', 'tile_skin').in('id', ids)
    if (error) throw error
    return (data as CosmeticRow[]).map(toSkin)
  },

  /** Keyset page of the collection, ordered by (sort, id), optionally one rarity. */
  async tileSkinPage(rarity: Rarity | null, after?: { sort: number; id: string }) {
    // the view hides exclusive skins this player holds no grant for
    let q = supabase.from('cosmetics_visible').select(COLUMNS).eq('kind', 'tile_skin')
      .order('sort').order('id').limit(SKIN_PAGE)
    if (rarity) q = q.eq('rarity', rarity)
    if (after) q = q.or(`sort.gt.${after.sort},and(sort.eq.${after.sort},id.gt.${after.id})`)
    const { data, error } = await q
    if (error) throw error
    return (data as CosmeticRow[]).map(toSkin)
  },

  async tileSkinCounts() {
    const { data, error } = await supabase.rpc('cosmetic_counts', { p_kind: 'tile_skin' })
    if (error) throw error
    return data as Partial<Record<Rarity, number>>
  },
}
