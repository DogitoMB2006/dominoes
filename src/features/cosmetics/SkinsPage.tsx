import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { AppHeader } from '@/app/AppHeader'
import { Button } from '@/shared/ui/Button'
import { toast } from '@/shared/ui/toast'
import { errorMessage } from '@/shared/supabase/errors'
import { equipTileSkin, useSessionStore } from '@/features/auth/sessionStore'
import { Tile } from '@/features/game/tiles/Tile'
import { DEFAULT_COSMETICS, tileSkinVars } from './registry'
import { cosmeticsService, SKIN_PAGE, type CatalogSkin } from './cosmeticsService'
import { cacheSkins, useTileSkin } from './skinStore'
import type { Rarity, TileSkin } from './types'
import styles from './SkinsPage.module.css'

const RARITIES: Array<{ id: Rarity; label: string }> = [
  { id: 'common', label: 'Común' },
  { id: 'uncommon', label: 'Poco común' },
  { id: 'epic', label: 'Épica' },
  { id: 'legendary', label: 'Legendaria' },
]
const rarityLabel = (r: Rarity) => RARITIES.find((x) => x.id === r)!.label

// the stage shows a small hand: a double, a blank and busy faces, so every pip color reads
const STAGE_TILES: Array<[number, number]> = [[6, 6], [5, 3], [4, 1], [2, 0], [6, 5]]

export function SkinsPage() {
  // the shop links here with ?skin=<id> so a new tile opens selected
  const [params] = useSearchParams()
  return (
    <div className={styles.shell}>
      <AppHeader />
      <main className={styles.main}>
        <h1 className="visually-hidden">Cosméticos</h1>
        <Collection key={params.get('skin')} initial={params.get('skin')} />
      </main>
    </div>
  )
}

function Collection({ initial }: { initial: string | null }) {
  const equipped = useSessionStore((s) => s.profile?.equipped?.tileSkin) ?? DEFAULT_COSMETICS.tileSkin
  const [selectedId, setSelectedId] = useState(initial)
  const [filter, setFilter] = useState<Rarity | 'all'>('all')
  const [equipping, setEquipping] = useState(false)
  // bumps on every successful equip so the stage replays its "equipped" moment
  const [equipNonce, setEquipNonce] = useState(0)

  const selected = useTileSkin(selectedId ?? equipped)
  const isEquipped = selected.id === equipped
  const { items, counts, hasMore, loading, failed, loadMore } = useCatalog(filter)
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0)

  async function equip() {
    if (equipping || isEquipped) return
    setEquipping(true)
    try {
      await equipTileSkin(selected.id)
      setEquipNonce((n) => n + 1)
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setEquipping(false)
    }
  }

  return (
        <div className={styles.layout}>
          <section className={styles.stage} data-rarity={selected.rarity} aria-labelledby="stage-name">
            <div className={styles.felt}>
              {/* keyed by skin so a new pick deals in; the nonce replays the equip pop */}
              <div key={`${selected.id}-${equipNonce}`} className={styles.fan} data-equipped-now={equipNonce > 0 && isEquipped || undefined}
                style={tileSkinVars(selected)}>
                {STAGE_TILES.map(([a, b], i) => (
                  <span key={i} className={styles.stageSlot} style={{ '--i': i } as React.CSSProperties}>
                    <Tile a={a} b={b} pipShape={selected.pipShape} effect={selected.effect} className={styles.stageTile} />
                  </span>
                ))}
              </div>
            </div>
            <div className={styles.info}>
              <span className={styles.rarity}>{rarityLabel(selected.rarity)}</span>
              <h2 id="stage-name" className={styles.name}>{selected.name}</h2>
              <p className={styles.desc}>{selected.description}</p>
              <div className={styles.equipRow}>
                {isEquipped ? (
                  <p className={styles.equippedNote} key={equipNonce} data-fresh={equipNonce > 0 || undefined}>
                    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    Equipada
                  </p>
                ) : (
                  <Button size="lg" loading={equipping} onClick={() => void equip()}>Equipar</Button>
                )}
              </div>
            </div>
          </section>

          <section className={styles.collection} aria-label="Colección">
            <div className={styles.filters} role="group" aria-label="Filtrar por rareza">
              <FilterChip label="Todas" count={total} on={filter === 'all'} onClick={() => setFilter('all')} />
              {RARITIES.map((r) => (
                <FilterChip key={r.id} rarity={r.id} label={r.label} count={counts[r.id] ?? 0}
                  on={filter === r.id} onClick={() => setFilter(r.id)} />
              ))}
            </div>
            {failed && items.length === 0 ? (
              <div className={styles.empty}>
                <p>No se pudo cargar la colección.</p>
                <Button variant="quiet" onClick={loadMore}>Reintentar</Button>
              </div>
            ) : !loading && items.length === 0 ? (
              <p className={styles.empty}>Todavía no hay skins de esta rareza. Llegarán más adelante.</p>
            ) : (
              <ul className={styles.grid} aria-busy={loading}>
                {items.map((skin) => (
                  <li key={skin.id}>
                    <SkinCard skin={skin} selected={skin.id === selected.id} equipped={skin.id === equipped}
                      onSelect={() => setSelectedId(skin.id)} />
                  </li>
                ))}
              </ul>
            )}
            {hasMore && items.length > 0 && (
              <Button variant="quiet" className={styles.more} loading={loading} onClick={loadMore}>Ver más skins</Button>
            )}
          </section>
        </div>
  )
}

/** One rarity's collection, a page at a time; switching the filter starts over. */
function useCatalog(filter: Rarity | 'all') {
  const [items, setItems] = useState<CatalogSkin[]>([])
  const [counts, setCounts] = useState<Partial<Record<Rarity, number>>>({})
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => { void cosmeticsService.tileSkinCounts().then(setCounts).catch(() => {}) }, [])

  const fetchPage = useCallback(async (after?: CatalogSkin) => {
    setLoading(true)
    setFailed(false)
    try {
      const page = await cosmeticsService.tileSkinPage(filter === 'all' ? null : filter, after)
      cacheSkins(page)
      setItems((prev) => (after ? [...prev, ...page] : page))
      setHasMore(page.length === SKIN_PAGE)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => { setItems([]); void fetchPage() }, [fetchPage])

  const loadMore = () => void fetchPage(items.at(-1))
  return { items, counts, hasMore, loading, failed, loadMore }
}

function FilterChip({ label, count, on, rarity, onClick }: { label: string; count: number; on: boolean; rarity?: Rarity; onClick: () => void }) {
  return (
    <button type="button" className={styles.chip} aria-pressed={on} data-rarity={rarity} onClick={onClick}>
      {label} <span className={styles.chipCount}>{count}</span>
    </button>
  )
}

function SkinCard({ skin, selected, equipped, onSelect }: { skin: TileSkin; selected: boolean; equipped: boolean; onSelect: () => void }) {
  return (
    <button type="button" className={styles.card} data-rarity={skin.rarity} aria-pressed={selected} onClick={onSelect}
      aria-label={`${skin.name}, ${rarityLabel(skin.rarity)}${equipped ? ', equipada' : ''}`}>
      <span className={styles.cardArt} style={tileSkinVars(skin)}>
        <Tile a={6} b={4} pipShape={skin.pipShape} effect={skin.effect} className={styles.cardTile} />
        <Tile a={3} b={5} pipShape={skin.pipShape} effect={skin.effect} className={styles.cardTile} />
      </span>
      <span className={styles.cardName}>{skin.name}</span>
      <span className={styles.cardRarity}>{rarityLabel(skin.rarity)}</span>
      {equipped && <span className={styles.cardBadge}>Equipada</span>}
    </button>
  )
}
