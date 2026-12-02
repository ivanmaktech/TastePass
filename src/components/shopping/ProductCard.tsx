import type { Product } from '../../types'
import { matchProduct } from '../../features/product-matching/engine'
import { useTastePass } from '../../store/TastePassContext'
import { Badge, GlassButton, GlassPanel } from '../ui/Glass'

export function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-500'
  if (score >= 55) return 'text-amber-500'
  return 'text-rose-400'
}

export function MatchScoreRing({ score, size = 56 }: { score: number; size?: number }) {
  const r = (size - 8) / 2
  const circ = 2 * Math.PI * r
  const color = score >= 80 ? '#10b981' : score >= 55 ? '#f59e0b' : '#fb7185'
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Match score ${score}%`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ede9fe" strokeWidth="5" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - score / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.28} fontWeight="700" fill="#3b2d5c">
        {score}
      </text>
    </svg>
  )
}

export function ProductCard({
  product,
  onSelect,
  comparable,
  onCompare,
}: {
  product: Product
  onSelect: (p: Product) => void
  comparable?: boolean
  onCompare?: (p: Product) => void
}) {
  const { preferences, savedIds, toggleSaved } = useTastePass()
  const result = matchProduct(product, preferences.filter((p) => p.status === 'confirmed'))
  const saved = savedIds.includes(product.id)

  return (
    <GlassPanel hover className="flex flex-col p-4 transition-shadow duration-200 hover:shadow-glass-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-lavender-100 to-pastel-blue text-4xl animate-float-slow">
          {product.image}
        </div>
        <div className="flex flex-col items-end gap-2">
          <MatchScoreRing score={result.score} />
          <span className="text-[10px] font-medium text-ink-faint">{Math.round(result.coverage * 100)}% info</span>
        </div>
      </div>
      <h3 className="mt-2 break-words font-display text-base font-semibold leading-snug text-ink">{product.name}</h3>
      <p className="text-xs text-ink-faint">{product.brand}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {product.attributes.style && <Badge tone="lavender">{product.attributes.style}</Badge>}
        {product.attributes.colour && <Badge tone="pink">{product.attributes.colour}</Badge>}
        {product.attributes.weightKg != null && <Badge tone="turquoise">{product.attributes.weightKg} kg</Badge>}
        {product.attributes.capacityL != null && <Badge tone="gold">{product.attributes.capacityL} L</Badge>}
      </div>
      <p className="mt-2 flex-1 text-sm text-ink-soft line-clamp-2">{product.description}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-display text-xl font-bold text-ink">${product.price}</span>
        <div className="flex gap-2">
          <GlassButton variant="ghost" className="!px-3 !py-1.5" title={saved ? 'Unsave' : 'Save'} onClick={() => toggleSaved(product)}>
            {saved ? '💜' : '🤍'}
          </GlassButton>
          {comparable && onCompare && (
            <GlassButton variant="ghost" className="!px-3 !py-1.5" title="Add to comparison" onClick={() => onCompare(product)}>
              ⚖️
            </GlassButton>
          )}
          <GlassButton onClick={() => onSelect(product)} aria-label={'View ' + product.name}>View →</GlassButton>
        </div>
      </div>
    </GlassPanel>
  )
}
