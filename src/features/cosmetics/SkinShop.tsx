import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Tile } from '@/features/game/tiles/Tile'
import { sfx } from '@/features/game/audio/sfx'
import { equipTileSkin, useSessionStore } from '@/features/auth/sessionStore'
import { errorMessage } from '@/shared/supabase/errors'
import { motionReduced } from '@/shared/prefs/prefsStore'
import { Button } from '@/shared/ui/Button'
import { IconCheck, IconCoins, IconCrown, IconRefresh } from '@/shared/ui/icons'
import { toast } from '@/shared/ui/toast'
import { cosmeticsService, type Offer, type Shop, type ShopAction } from './cosmeticsService'
import { DEFAULT_COSMETICS, tileSkinVars } from './registry'
import { cacheSkins } from './skinStore'
import { spinTicks } from './spinTicks'
import styles from './SkinShop.module.css'

const rarity = { common: 'Común', uncommon: 'Poco común', epic: 'Épica', legendary: 'Legendaria' }
const rank = { common: 0, uncommon: 1, epic: 2, legendary: 3 }
const CHEST = '/shop/cofre.webp'
const TABS = ['Ofertas', 'Cofres'] as const
// the roll's curve and length live here and in the CSS `roll` animation: change both
const ROLL_MS = 3000
const ROLL_CURVE: [number, number, number, number] = [0.32, 0.72, 0, 1]
const STRIP = 25
const WINNER_SLOT = 22

function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':')
}

const vars = (more: Record<string, string | number>) => more as CSSProperties
const buzz = (ms: number | number[]) => { if (!motionReduced()) navigator.vibrate?.(ms) }

function Price({ value }: { value: number }) {
  return <><IconCoins size={18} /><span className={styles.num}>{value.toLocaleString('es-DO')}</span></>
}

interface Props {
  onBalance: (coins: number) => void
  onSelect: (id: string) => void
}

export function SkinShop({ onBalance, onSelect }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Ofertas')
  const [shop, setShop] = useState<Shop>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [prize, setPrize] = useState<Offer>()
  const [fresh, setFresh] = useState<string>()
  const [now, setNow] = useState(0)
  const offset = useRef(0)
  const pending = useRef(false)
  const mounted = useRef(false)

  const request = useCallback(async (action: ShopAction, revision?: number, id?: string) => {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setFailed(false)
    try {
      const result = await cosmeticsService.shop(action, revision, id)
      if (!mounted.current) return
      offset.current = Date.parse(result.now) - Date.now()
      setNow(Date.parse(result.now))
      setShop(result)
      onBalance(result.coins)
      cacheSkins(result.items)
      const won = result.items.find(item => item.id === result.reward)
      if (action === 'open' && won) setPrize(won)
      if (action === 'buy' && won) {
        setFresh(won.id)
        sfx.play('bonus')
        buzz(25)
      }
      if (action === 'crate') {
        sfx.play('place')
        buzz(25)
        setTab('Cofres')
      }
    } catch (error) {
      if (mounted.current) {
        const code = (error as { message?: string })?.message
        if (code === 'crate_limit') toast('Ya abriste tres cofres en las últimas dos horas.', 'error')
        if (code === 'shop_stale') toast('La tienda cambió. Actualiza para ver las ofertas y el saldo.', 'error')
        setFailed(true)
      }
    } finally {
      pending.current = false
      if (mounted.current) setBusy(false)
    }
  }, [onBalance])

  useEffect(() => {
    mounted.current = true
    void request('visit')
    const tick = window.setInterval(() => setNow(Date.now() + offset.current), 1000)
    const refresh = () => { if (!document.hidden) void request('visit') }
    document.addEventListener('visibilitychange', refresh)
    return () => {
      mounted.current = false
      clearInterval(tick)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [request])

  useEffect(() => {
    if (shop && !busy && !failed && now >= Date.parse(shop.reset)) void request('visit')
  }, [shop, busy, failed, now, request])

  if (failed) return <div className={styles.notice} role="alert">
    <p>No se pudo confirmar la tienda. Actualiza antes de seguir.</p>
    <Button variant="quiet" onClick={() => void request('visit')}>Actualizar</Button>
  </div>
  if (!shop) return <div className={styles.loading} role="status" aria-label="Cargando tienda">
    <span /><span /><span />
  </div>

  const pool = shop.items.filter(item => item.price === null)
  const available = pool.filter(item => !item.owned)
  const total = available.reduce((sum, item) => sum + item.weight, 0)
  const slots = shop.slots.map(t => Date.parse(t)).filter(t => t > now)
  const left = 3 - slots.length
  const full = available.length <= shop.crates
  const canOpen = shop.crates > 0 && left > 0 && available.length > 0
  const tabIndex = TABS.indexOf(tab)
  const showcase = [...pool].sort((a, b) => rank[b.rarity] - rank[a.rarity]).slice(0, 4)
  const buyCrate = () => void request('crate', shop.revision)

  return (
    <div className={styles.shop} aria-busy={busy}>
      <div className={styles.bar}>
        <div className={styles.segments} role="tablist" aria-label="Tienda" style={vars({ '--i': tabIndex })}>
          <span className={styles.segPill} aria-hidden />
          {TABS.map(name => (
            <button type="button" role="tab" key={name} aria-selected={tab === name} onClick={() => setTab(name)}>
              {name}
              {name === 'Cofres' && shop.crates > 0 && <span className={styles.badge} key={shop.crates}>{shop.crates}</span>}
            </button>
          ))}
        </div>
        {tab === 'Ofertas' && <span className={styles.timer} aria-label={`Se renueva en ${clock(Date.parse(shop.reset) - now)}`}>
          <IconRefresh size={16} /><span className={styles.num}>{clock(Date.parse(shop.reset) - now)}</span>
        </span>}
      </div>

      <div key={tab} className={styles.panel} role="tabpanel" aria-label={tab} data-from={tabIndex ? 'right' : 'left'}>
        {tab === 'Ofertas' ? <>
          <ul className={styles.offers}>
            {shop.items.map((item, i) => item.price !== null && (
              <li key={item.id} className={styles.offer} data-rarity={item.rarity} data-owned={item.owned || undefined}
                data-fresh={fresh === item.id || undefined} style={{ ...tileSkinVars(item), '--i': i } as CSSProperties}>
                <span className={styles.chip}>{rarity[item.rarity]}</span>
                <div className={styles.showcase} aria-hidden>
                  <Tile a={6} b={4} pipShape={item.pipShape} effect={item.effect} className={styles.offerTile} />
                  <Tile a={5} b={2} pipShape={item.pipShape} effect={item.effect} className={styles.offerTile} />
                </div>
                <h2 className={styles.offerName}>{item.name}</h2>
                {item.owned
                  ? <button type="button" className={styles.owned} onClick={() => onSelect(item.id)}
                      aria-label={`${item.name} ya está en tu colección. Ver`}>
                      <IconCheck size={18} />En colección
                    </button>
                  : <button type="button" className={styles.gold} disabled={busy || shop.coins < item.price}
                      aria-label={`Comprar ${item.name} por ${item.price} monedas`}
                      onClick={() => void request('buy', shop.revision, item.id)}>
                      <Price value={item.price} />
                    </button>}
              </li>
            ))}
          </ul>

          <section className={styles.banner} aria-labelledby="crate-title">
            <img src={CHEST} alt="" className={styles.bannerChest} draggable={false} />
            <div className={styles.bannerBody}>
              <h2 id="crate-title"><IconCrown size={22} />Cofre de fichas</h2>
              <p>{available.length ? `${available.length} fichas por descubrir` : 'Ya las tienes todas'}</p>
              <div className={styles.actions}>
                {!full && <button type="button" className={styles.gold} disabled={busy || shop.coins < shop.cratePrice}
                  aria-label={`Comprar cofre por ${shop.cratePrice} monedas`} onClick={buyCrate}>
                  <Price value={shop.cratePrice} />
                </button>}
                <button type="button" className={styles.ghost} onClick={() => setTab('Cofres')}>
                  Mis cofres<span className={styles.count}>{shop.crates}</span>
                </button>
              </div>
            </div>
            <div className={styles.bannerFan} aria-hidden>
              {showcase.map((item, i) => (
                <span key={item.id} style={{ ...tileSkinVars(item), '--i': i, '--n': showcase.length } as CSSProperties}>
                  <Tile a={6 - i} b={i + 1} pipShape={item.pipShape} effect={item.effect} className={styles.fanTile} />
                </span>
              ))}
            </div>
          </section>
        </> : <>
          <section className={styles.vault} aria-labelledby="vault-title">
            <h2 id="vault-title" className="visually-hidden">Mis cofres: {shop.crates}</h2>
            <div className={styles.hero} data-ready={canOpen || undefined}>
              <span className={styles.halo} aria-hidden />
              <img src={CHEST} alt="" className={styles.heroChest} draggable={false} />
              <span className={styles.floor} aria-hidden />
              {shop.crates > 0 && <span className={styles.heroCount} key={shop.crates} aria-hidden>×{shop.crates}</span>}
            </div>
            {available.length > 0 && <div className={styles.limit}
              aria-label={left ? `Puedes abrir ${left} de 3 cofres ahora` : `Próxima apertura en ${clock(slots[0]! - now)}`}>
              {[0, 1, 2].map(i => <span key={i} data-on={i < left || undefined} aria-hidden />)}
              {!left && <span className={styles.num} aria-hidden>{clock(slots[0]! - now)}</span>}
            </div>}
            <div className={styles.actions}>
              {shop.crates > 0 && <button type="button" className={`${styles.gold} ${styles.big}`} disabled={busy || !canOpen}
                onClick={() => void request('open', shop.revision)}>Abrir</button>}
              {!full && <button type="button" className={shop.crates ? styles.ghost : `${styles.gold} ${styles.big}`}
                disabled={busy || shop.coins < shop.cratePrice}
                aria-label={`Comprar cofre por ${shop.cratePrice} monedas`} onClick={buyCrate}>
                Comprar <Price value={shop.cratePrice} />
              </button>}
            </div>
          </section>

          <section className={styles.contents} aria-labelledby="contents-title">
            <h2 id="contents-title">Contenido</h2>
            <ul>
              {[...pool].sort((a, b) => Number(a.owned) - Number(b.owned) || rank[b.rarity] - rank[a.rarity]).map((item, i) => (
                <li key={item.id} data-rarity={item.rarity} data-owned={item.owned || undefined}
                  style={{ ...tileSkinVars(item), '--i': i } as CSSProperties}>
                  <Tile a={6} b={3} pipShape={item.pipShape} effect={item.effect} className={styles.miniTile} />
                  <span className={styles.miniName}>{item.name}</span>
                  <span className={styles.odds}>
                    {item.owned ? <><IconCheck size={14} /><span className="visually-hidden">En colección</span></>
                      : (item.weight / total).toLocaleString('es-DO', { style: 'percent', maximumFractionDigits: 1 })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>}
      </div>
      {prize && <Reveal prize={prize} pool={pool} onClose={() => setPrize(undefined)} />}
    </div>
  )
}

type Phase = 'chest' | 'spin' | 'won'

function Reveal({ prize, pool, onClose }: { prize: Offer; pool: Offer[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [phase, setPhase] = useState<Phase>(() => motionReduced() ? 'won' : 'chest')
  const [equipping, setEquipping] = useState(false)
  const equipped = useSessionStore(s => s.profile?.equipped?.tileSkin) ?? DEFAULT_COSMETICS.tileSkin
  const [strip] = useState(() => {
    const choices = pool.filter(item => !item.owned || item.id === prize.id)
    const winner = choices.indexOf(prize)
    return Array.from({ length: STRIP }, (_, i) => choices.at((winner + i - WINNER_SLOT) % choices.length)!)
  })

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
  }, [])

  useEffect(() => {
    if (phase === 'won') {
      sfx.play(prize.rarity === 'legendary' || prize.rarity === 'epic' ? 'win' : 'bonus')
      buzz(prize.rarity === 'legendary' ? [30, 60, 30, 60, 80] : 40)
      return
    }
    const timers: number[] = []
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    if (phase === 'chest') {
      ;[0, 380, 640, 820].forEach(ms => later(ms, () => { sfx.play('place'); buzz(12) }))
      later(1000, () => { sfx.play('bonus'); buzz(30) })
      later(1550, () => setPhase('spin'))
    } else {
      // the strip starts 2 slots in and stops 20 slots later, on the winner
      spinTicks(WINNER_SLOT - 2, ROLL_MS, ROLL_CURVE).forEach(ms => later(ms, () => { sfx.play('deal'); buzz(6) }))
      later(ROLL_MS + 650, () => setPhase('won'))
    }
    return () => timers.forEach(clearTimeout)
  }, [phase, prize])

  async function equip() {
    if (equipping) return
    setEquipping(true)
    try {
      await equipTileSkin(prize.id)
      toast(`${prize.name} equipada.`)
      ref.current?.close()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setEquipping(false)
    }
  }

  const skip = () => { if (phase !== 'won') setPhase('won') }

  return (
    <dialog ref={ref} className={styles.reveal} data-phase={phase} data-rarity={prize.rarity}
      aria-labelledby="reveal-title" onClose={onClose} onClick={skip}
      onCancel={e => { if (phase !== 'won') { e.preventDefault(); skip() } }}>
      <h2 id="reveal-title" className="visually-hidden">{phase === 'won' ? `Nueva ficha: ${prize.name}` : 'Abriendo cofre'}</h2>

      {phase === 'chest' && <div className={styles.opening} aria-hidden>
        <span className={styles.beam} />
        <div className={styles.openChest}>
          <img src={CHEST} alt="" className={styles.chestBase} draggable={false} />
          <img src={CHEST} alt="" className={styles.chestLid} draggable={false} />
        </div>
        {Array.from({ length: 14 }, (_, i) => <span key={i} className={styles.spark} style={vars({ '--i': i })} />)}
      </div>}

      {phase === 'spin' && <div className={styles.window} aria-hidden>
        <div className={styles.strip}>
          {strip.map((item, i) => (
            <div key={i} data-rarity={item.rarity} data-hit={i === WINNER_SLOT || undefined} style={tileSkinVars(item)}>
              <Tile a={6} b={4} pipShape={item.pipShape} effect={item.effect} className={styles.stripTile} />
              <span>{item.name}</span>
            </div>
          ))}
        </div>
      </div>}

      {phase === 'won' && <div className={styles.prize} role="status">
        <span className={styles.rays} aria-hidden />
        {Array.from({ length: 18 }, (_, i) => <span key={i} className={styles.burst} style={vars({ '--i': i })} aria-hidden />)}
        <div className={styles.prizeTiles} style={tileSkinVars(prize)} aria-hidden>
          <Tile a={6} b={6} pipShape={prize.pipShape} effect={prize.effect} className={styles.prizeTile} />
          <Tile a={5} b={3} pipShape={prize.pipShape} effect={prize.effect} className={styles.prizeTile} />
        </div>
        <span className={styles.chip}>{rarity[prize.rarity]}</span>
        <p className={styles.prizeName}>{prize.name}</p>
        <div className={styles.actions}>
          {equipped === prize.id
            ? <span className={styles.ghost}><IconCheck size={18} />Equipada</span>
            : <button type="button" className={`${styles.gold} ${styles.big}`} disabled={equipping}
                onClick={e => { e.stopPropagation(); void equip() }}>Equipar</button>}
          <button type="button" className={styles.ghost} onClick={e => { e.stopPropagation(); ref.current?.close() }}>Listo</button>
        </div>
      </div>}

      {phase !== 'won' && <button type="button" className={styles.skip} onClick={e => { e.stopPropagation(); skip() }}>Saltar</button>}
    </dialog>
  )
}
