import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { MarketplaceId, Product } from '../types'
import { matchProduct } from '../features/product-matching/engine'
import { getProducts } from '../services/store'
import { useTastePass } from '../store/TastePassContext'
import { ProductCard } from '../components/shopping/ProductCard'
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

  const tabs: { id: Tab; label: string }[] = [
    { id: 'aurora', label: '✨ Aurora Market' },
    { id: 'nova', label: '🛰️ Nova Bazaar' },
    { id: 'all', label: 'All products' },
  ]

  const [query, setQuery] = useState('')
  const visible = useMemo(() => {
    if (!query.trim()) return sorted
    const q = query.toLowerCase()
    return sorted.filter((p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q))
  }, [sorted, query])

  return (
    <div>
      {/* storefront tabs */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400 ${
              tab === t.id
                ? 'bg-gradient-to-r from-amber-300 to-pastel-pink text-white shadow-glow'
                : 'border border-white/60 bg-white/50 text-ink-soft hover:bg-white/80'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* search */}
      <div className="relative mb-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products…"
          aria-label="Search products"
          className="w-full rounded-2xl border border-white/60 bg-white/60 px-4 py-2.5 pl-9 text-sm text-ink placeholder:text-ink-faint shadow-glass backdrop-blur-xl focus:border-lavender-300 focus:outline-none focus:ring-2 focus:ring-lavender-300/60"
        />
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-faint">🔍</span>
      </div>

      <p className="mb-3 px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
        {visible.length} product{visible.length === 1 ? '' : 's'} matching your taste
      </p>

      {confirmed.length === 0 && (
        <GlassPanel className="mb-3 border-amber-200/60 bg-amber-50/50 p-3.5 text-xs text-ink-soft">
          ⚡ Your Shopping DNA is empty, so scores are 0%. Take the quiz or visit the DNA Sanctuary to personalise matches.
        </GlassPanel>
      )}

      {compare.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/60 bg-white/50 px-3.5 py-2.5 shadow-glass backdrop-blur-xl">
          <p className="min-w-0 flex-1 break-words text-[11px] text-ink-soft">
            Comparing: <strong className="text-ink">{compare.map((p) => p.name).join(' vs ')}</strong>
          </p>
          <div className="flex gap-1.5">
            <GlassButton className="!py-1 !text-[11px]" onClick={() => setShowCompare(true)}>Compare ⚖️</GlassButton>
            <GlassButton variant="ghost" className="!py-1 !text-[11px]" onClick={() => setCompare([])}>Clear</GlassButton>
          </div>
        </div>
      )}

      <div className="grid gap-3 grid-cols-1">
        {visible.map((p, i) => (
          <div key={p.id} className="relative">
            {confirmed.length > 0 && i === 0 && query === '' && tab !== 'all' && (
              <span className="absolute -top-2 left-3 z-10 rounded-full bg-gradient-to-r from-amber-300 to-pastel-pink px-2.5 py-0.5 text-[10px] font-bold text-white shadow-glow">
                BEST MATCH
              </span>
            )}
            <ProductCard product={p} onSelect={setSelected} comparable onCompare={toggleCompare} />
          </div>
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
