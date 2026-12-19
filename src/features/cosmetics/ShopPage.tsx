import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AppHeader } from '@/app/AppHeader'
import { SkinShop } from './SkinShop'
// shell, main and the shared rarity colors
import styles from './SkinsPage.module.css'

export function ShopPage() {
  const [coins, setCoins] = useState<number>()
  const navigate = useNavigate()
  return (
    <div className={styles.shell}>
      <AppHeader coins={coins} />
      <main className={styles.main}>
        <h1 className="visually-hidden">Tienda</h1>
        <SkinShop onBalance={setCoins} onSelect={id => void navigate(`/fichas?skin=${encodeURIComponent(id)}`, { viewTransition: true })} />
      </main>
    </div>
  )
}
