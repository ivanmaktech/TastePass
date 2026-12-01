import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { MarketplaceId, Product } from '../types'
import { matchProduct } from '../features/product-matching/engine'
import { getProducts } from '../services/store'
import { useTastePass } from '../store/TastePassContext'
import { ProductCard, MatchScoreRing } from '../components/shopping/ProductCard'
import { ProductDetailModal } from '../components/shopping/ProductDetailModal'
import { Badge, GlassButton, GlassPanel } from '../components/ui/Glass'

type Tab = MarketplaceId | 'all'

export function MarketplaceWorld({ highlight = null }: { highlight?: string | null }) {
  const { preferences } = useTastePass()
  const [tab, setTab] = useState<Tab>('aurora')
  const [selected, setSelected] = useState<Product | null>(null)
  const [compare, setCompare] = useState<Product[]>([])
  const [showCompare, setShowCompare] = useState(false)

  // landmark-driven behaviour
  useEffect(() => {
    if (highlight === 'mkt-lazada') setTab('nova')
    if (highlight === 'mkt-shopee') setTab('aurora')
    if (highlight === 'mkt-all') setTab('all')
  }, [highlight])

  const confirmed = useMemo(() => preferences.filter((p) => p.status === 'confirmed'), [preferences])
  const products = useMemo(() => getProducts(tab === 'all' ? undefined : (tab as MarketplaceId)), [tab])
  const sorted = useMemo(
    () =>
      [...products].sort(
        (a, b) => matchProduct(b, confirmed).score - matchProduct(a, confirmed).score,
      ),
    [products, confirmed],
  )

  const toggleCompare = (p: Product) => {
    setCompare((prev) => {
      if (prev.find((x) => x.id === p.id)) return prev.filter((x) => x.id !== p.id)
      const next = [...prev, p]
      return next.slice(Math.max(0, next.length - 2))
    })
  }

  const recs = useMemo(() => {
    if (sorted.length === 0) return null
    const scored = sorted.map((p) => ({ p, r: matchProduct(p, confirmed) }))
    const bestMatch = scored[0]
    const bestValue = [...scored].sort((a, b) => b.r.score / Math.max(b.p.price, 1) - a.r.score / Math.max(a.p.price, 1))[0]
    return { bestMatch, bestValue }
  }, [sorted, confirmed])

  const tabs: { id: Tab; label: string }[] = [
    { id: 'aurora', label: '✨ Aurora Market' },
    { id: 'nova', label: '🛰️ Nova Bazaar' },
    { id: 'all', label: 'All products' },
  ]

  return (
    <div className="px-4 pb-24 pt-6">
      <div className="mb-6 text-center">
        <span className="text-5xl animate-float inline-block">🏬</span>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Marketplace Realm</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Two storefronts, one Shopping DNA — scores update everywhere when your preferences change.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 ${
              tab === t.id
                ? 'bg-gradient-to-r from-lavender-500 to-lavender-400 text-white shadow-glow'
                : 'border border-lavender-200 bg-white/60 text-ink-soft hover:bg-white/90'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {recs && confirmed.length > 0 && (
        <div className="mb-8 grid gap-3 grid-cols-1">
          <GlassPanel className="flex items-center gap-4 p-4">
            <span className="text-3xl">🏆</span>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-lavender-500">Best Match</p>
              <p className="font-medium text-ink">{recs.bestMatch.p.name}</p>
            </div>
            <MatchScoreRing score={recs.bestMatch.r.score} size={44} />
          </GlassPanel>
          <GlassPanel className="flex items-center gap-4 p-4">
            <span className="text-3xl">💡</span>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-lavender-500">Best Value</p>
              <p className="font-medium text-ink">{recs.bestValue.p.name} · ${recs.bestValue.p.price}</p>
            </div>
            <MatchScoreRing score={recs.bestValue.r.score} size={44} />
          </GlassPanel>
        </div>
      )}

      {confirmed.length === 0 && (
        <GlassPanel className="mb-6 border-amber-200 bg-amber-50/60 p-4 text-sm text-ink-soft">
          ⚡ Your Shopping DNA is empty, so match scores are 0%. Visit the <strong>DNA Sanctuary</strong> or the onboarding quiz to personalise your scores.
        </GlassPanel>
      )}

      {compare.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lavender-200 bg-white/70 px-4 py-3">
          <p className="min-w-0 flex-1 break-words text-xs text-ink-soft">
            Comparing: <strong className="text-ink">{compare.map((p) => p.name).join(' vs ')}</strong>
          </p>
          <div className="flex gap-2">
            <GlassButton className="!py-1.5 !text-xs" onClick={() => setShowCompare(true)}>Compare ⚖️</GlassButton>
            <GlassButton variant="ghost" className="!py-1.5 !text-xs" onClick={() => setCompare([])}>Clear</GlassButton>
          </div>
        </div>
      )}

      <div className="grid gap-4 grid-cols-1">
        {sorted.map((p) => (
          <ProductCard key={p.id} product={p} onSelect={setSelected} comparable onCompare={toggleCompare} />
        ))}
      </div>

      <AnimatePresence>
        {selected && <ProductDetailModal product={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
      {showCompare && <CompareModal products={compare} onClose={() => setShowCompare(false)} />}
    </div>
  )
}

function CompareModal({ products, onClose }: { products: Product[]; onClose: () => void }) {
  const { preferences } = useTastePass()
  const confirmed = preferences.filter((p) => p.status === 'confirmed')
  const rows: { label: string; get: (p: Product) => string }[] = [
    { label: 'Price', get: (p) => `$${p.price}` },
    { label: 'Style', get: (p) => p.attributes.style ?? '—' },
    { label: 'Colour', get: (p) => p.attributes.colour ?? '—' },
    { label: 'Weight', get: (p) => (p.attributes.weightKg != null ? `${p.attributes.weightKg} kg` : 'unknown') },
    { label: 'Capacity', get: (p) => (p.attributes.capacityL != null ? `${p.attributes.capacityL} L` : 'unknown') },
    { label: 'Material', get: (p) => p.attributes.material ?? 'unknown' },
    { label: 'Waterproof', get: (p) => (p.attributes.waterproof != null ? (p.attributes.waterproof ? 'Yes' : 'No') : 'unknown') },
    { label: 'Laptop sleeve', get: (p) => (p.attributes.laptopSleeve != null ? (p.attributes.laptopSleeve ? 'Yes' : 'No') : 'unknown') },
    { label: 'Durability', get: (p) => p.attributes.durability ?? 'unknown' },
    { label: 'Warranty', get: (p) => (p.attributes.warrantyYears != null ? `${p.attributes.warrantyYears} yr` : 'unknown') },
  ]

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-lavender-600/20 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-label="Product comparison">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl overflow-y-auto max-h-[88vh]">
        <GlassPanel className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-ink">Product comparison</h3>
            <GlassButton variant="ghost" className="!py-1.5 !text-xs" onClick={onClose}>Close</GlassButton>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="p-2 text-left text-xs uppercase text-ink-faint">Attribute</th>
                  {products.map((p) => {
                    const score = matchProduct(p, confirmed).score
                    return (
                      <th key={p.id} className="p-2 text-left">
                        <p className="font-medium text-ink">{p.name}</p>
                        <Badge tone={score >= 80 ? 'turquoise' : score >= 55 ? 'gold' : 'grey'}>{score}% match</Badge>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-t border-lavender-100">
                    <td className="p-2 text-xs font-medium uppercase text-ink-faint">{row.label}</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-2 text-ink-soft">{row.get(p)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      </div>
    </div>
  )
}
