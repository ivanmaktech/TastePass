import { useMemo } from 'react'
import { getEvents, getProducts, getSavedProductIds } from '../services/store'
import { matchProduct } from '../features/product-matching/engine'
import { useTastePass } from '../store/TastePassContext'
import { Badge, GlassPanel } from '../components/ui/Glass'

// All insights computed from actual stored data only (PRD 4.2 World E).

export function ObservatoryWorld({ highlight = null }: { highlight?: string | null }) {
  const { preferences } = useTastePass()
  const events = useMemo(() => getEvents(), [])
  const savedIds = useMemo(() => getSavedProductIds(), [events])
  const products = useMemo(() => getProducts(), [])
  const confirmed = preferences.filter((p) => p.status === 'confirmed')

  const saved = products.filter((p) => savedIds.includes(p.id))
  const style = confirmed.find((p) => p.key === 'style.style')?.value
  const colour = confirmed.find((p) => p.key === 'colour.colour')?.value
  const maxBudget = confirmed.find((p) => p.key === 'budget.max')?.value

  const topMatches = useMemo(
    () =>
      [...products]
        .map((p) => ({ p, r: matchProduct(p, confirmed) }))
        .sort((a, b) => b.r.score - a.r.score)
        .slice(0, 3),
    [products, confirmed],
  )

  const recent = [...events].sort((a, b) => b.timestamp - a.timestamp).slice(0, 6)

  // landmark → the panel section it maps to (ring-highlighted when selected)
  const highlightMap: Record<string, number> = {
    'obs-budget': 0,
    'obs-saved': 1,
    'obs-style': 2,
    'obs-radar': 3,
    'obs-colour': 0,
    'obs-timeline': 3,
  }
  const highlightedIdx = highlight ? highlightMap[highlight] : undefined

  return (
    <div>
      <p className="mb-5 px-1 text-base font-bold uppercase tracking-wider text-ink-faint">Every insight is computed from your real stored data</p>

      <div className="grid gap-5 grid-cols-1">
        <GlassPanel className={"p-7 transition-all " + (highlightedIdx === 0 ? " ring-2 ring-lavender-400 shadow-glow" : "")}>
          <h3 className="font-display text-base font-semibold text-ink">🧬 Your Shopping DNA snapshot</h3>
          {confirmed.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">No confirmed preferences yet.</p>
          ) : (
            <div className="mt-4 space-y-4 text-sm leading-relaxed">
              {style && <p className="text-ink-soft">Preferred style: <strong className="text-ink">{style}</strong></p>}
              {colour && <p className="text-ink-soft">Preferred colours: <strong className="text-ink">{colour}</strong></p>}
              {maxBudget != null && <p className="text-ink-soft">Budget ceiling: <strong className="text-ink">${maxBudget}</strong></p>}
              <p className="text-ink-soft">
                {confirmed.filter((p) => p.source === 'feedback').length} learned · {confirmed.filter((p) => p.source === 'quiz').length} from quiz · {confirmed.filter((p) => p.source === 'user').length} added manually
              </p>
            </div>
          )}
        </GlassPanel>

        <GlassPanel className={"p-7 transition-all " + (highlightedIdx === 1 ? " ring-2 ring-lavender-400 shadow-glow" : "")}>
          <h3 className="font-display text-base font-semibold text-ink">💜 Saved products</h3>
          {saved.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">Nothing saved yet. Tap 🤍 on a product card to save it.</p>
          ) : (
            <ul className="mt-4 space-y-4 text-sm leading-relaxed">
              {saved.map((p) => (
                <li key={p.id} className="flex items-center justify-between">
                  <span className="text-ink">{p.name}</span>
                  <span className="text-ink-faint">${p.price}</span>
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>

        <GlassPanel className={"p-7 transition-all " + (highlightedIdx === 2 ? " ring-2 ring-lavender-400 shadow-glow" : "")}>
          <h3 className="font-display text-base font-semibold text-ink">🏆 Top matches right now</h3>
          <ul className="mt-4 space-y-4 text-sm leading-relaxed">
            {topMatches.map(({ p, r }) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span className="text-ink">{p.name}</span>
                <Badge tone={r.score >= 80 ? 'turquoise' : r.score >= 55 ? 'gold' : 'grey'}>{r.score}%</Badge>
              </li>
            ))}
          </ul>
        </GlassPanel>

        <GlassPanel className={"p-7 transition-all " + (highlightedIdx === 3 ? " ring-2 ring-lavender-400 shadow-glow" : "")}>
          <h3 className="font-display text-base font-semibold text-ink">📊 Recent activity</h3>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">No activity recorded yet.</p>
          ) : (
            <ul className="mt-4 space-y-4 text-sm leading-relaxed">
              {recent.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2">
                  <span className="text-ink-soft">{e.label}</span>
                  <span className="text-sm text-ink-faint">{new Date(e.timestamp).toLocaleTimeString()}</span>
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>
      </div>
    </div>
  )
}
