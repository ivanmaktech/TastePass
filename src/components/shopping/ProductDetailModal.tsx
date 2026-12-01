import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Product } from '../../types'
import { matchProduct } from '../../features/product-matching/engine'
import { applyCandidate, feedbackOptions } from '../../features/preference-learning/learning'
import type { Candidate } from '../../features/preference-learning/learning'
import { logEvent } from '../../services/store'
import { useTastePass } from '../../store/TastePassContext'
import { Badge, GlassButton, GlassPanel } from '../ui/Glass'
import { MatchScoreRing } from './ProductCard'

export function ProductDetailModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { preferences, refresh, toggleSaved, savedIds } = useTastePass()
  const confirmed = preferences.filter((p) => p.status === 'confirmed')
  const result = matchProduct(product, confirmed)
  const [candidate, setCandidate] = useState<Candidate | null>(null)
  const [applied, setApplied] = useState<string[]>([])
  const saved = savedIds.includes(product.id)

  const handleFeedback = (id: string) => {
    const option = feedbackOptions.find((o) => o.id === id)
    if (!option) return
    logEvent({ type: 'feedback', productId: product.id, marketplace: product.marketplace, label: option.label })
    const built = option.build(product)
    if (!built) {
      setCandidate(null)
      return
    }
    if (built.preference.status === 'pending') {
      setCandidate(built) // ask before storing (PRD 8.4 / 5.6)
    } else {
      applyCandidate(built, product)
      refresh()
    }
    setApplied((prev) => [...prev, id])
  }

  const confirmCandidate = () => {
    if (!candidate) return
    const pref = { ...candidate.preference, status: 'confirmed' as const, confidence: 1 }
    applyCandidate({ preference: pref, message: candidate.message }, product)
    setCandidate(null)
    refresh()
  }

  const unknownList = result.factors.filter((f) => f.status === 'unknown' && f.detail)

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 flex items-center justify-center bg-lavender-600/20 backdrop-blur-sm p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
      >
        <motion.div
          initial={{ scale: 0.95, y: 16 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 16 }}
          transition={{ type: 'spring', damping: 24, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[88vh] w-full max-w-2xl overflow-y-auto"
        >
          <GlassPanel className="p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-lavender-100 to-pastel-blue text-5xl animate-float-slow">
                  {product.image}
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">{product.name}</h2>
                  <p className="text-sm text-ink-faint">{product.brand} · {product.marketplace === 'aurora' ? 'Aurora Market' : 'Nova Bazaar'}</p>
                  <p className="mt-1 font-display text-xl font-bold text-ink">${product.price}</p>
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <MatchScoreRing score={result.score} size={72} />
                <span className="text-xs font-medium text-ink-soft">Personal Match</span>
              </div>
            </div>

            <p className="mt-4 text-sm text-ink-soft">{product.description}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {product.attributes.weightKg != null && <Spec label="Weight" value={`${product.attributes.weightKg} kg`} />}
              {product.attributes.capacityL != null && <Spec label="Capacity" value={`${product.attributes.capacityL} L`} />}
              {product.attributes.material && <Spec label="Material" value={product.attributes.material} />}
              {product.attributes.durability && <Spec label="Durability" value={product.attributes.durability} />}
              {product.attributes.waterproof != null && <Spec label="Waterproof" value={product.attributes.waterproof ? 'Yes' : 'No'} />}
              {product.attributes.laptopSleeve != null && <Spec label="Laptop sleeve" value={product.attributes.laptopSleeve ? 'Yes' : 'No'} />}
              {product.attributes.warrantyYears != null && <Spec label="Warranty" value={`${product.attributes.warrantyYears} yr`} />}
              {product.attributes.style && <Spec label="Style" value={product.attributes.style} />}
              {product.attributes.colour && <Spec label="Colour" value={product.attributes.colour} />}
            </div>

            <div className="mt-6 space-y-4">
              {result.matches.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-emerald-600">✓ Why it matches you</h4>
                  <ul className="mt-1 space-y-1 text-sm text-ink-soft">
                    {result.matches.map((m, i) => <li key={i}>• {m}</li>)}
                  </ul>
                </div>
              )}
              {result.mismatches.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-rose-500">⚠ Potential concerns</h4>
                  <ul className="mt-1 space-y-1 text-sm text-ink-soft">
                    {result.mismatches.map((m, i) => <li key={i}>• {m}</li>)}
                  </ul>
                </div>
              )}
              {unknownList.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-ink-soft">? Unknown information</h4>
                  <ul className="mt-1 space-y-1 text-sm text-ink-faint">
                    {unknownList.map((f, i) => <li key={i}>• {f.detail}</li>)}
                  </ul>
                </div>
              )}
              <div className="flex items-center gap-2 text-xs text-ink-faint">
                <Badge tone="grey">Information coverage: {Math.round(result.coverage * 100)}%</Badge>
              </div>
            </div>

            <div className="mt-6 border-t border-lavender-100 pt-5">
              <h4 className="text-sm font-semibold text-ink">Teach TasteBuddy</h4>
              <p className="text-xs text-ink-faint">Your feedback may update your Shopping DNA across both marketplaces.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {feedbackOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => handleFeedback(opt.id)}
                    disabled={applied.includes(opt.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 ${
                      applied.includes(opt.id)
                        ? 'border-lavender-200 bg-lavender-100 text-lavender-400'
                        : 'border-lavender-200 bg-white/70 text-ink-soft hover:bg-white hover:border-lavender-300'
                    }`}
                  >
                    {opt.icon} {opt.label}
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {candidate && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="mt-4 rounded-2xl border border-lavender-200 bg-lavender-50/80 p-4"
                  >
                    <p className="text-sm text-ink">🤖 {candidate.message}</p>
                    <p className="mt-1 text-xs text-ink-faint">
                      Learned preference: <strong>{candidate.preference.label}</strong> ({candidate.preference.category})
                    </p>
                    <div className="mt-3 flex gap-2">
                      <GlassButton onClick={confirmCandidate} className="!py-1.5 !text-xs">Yes, save it</GlassButton>
                      <GlassButton variant="ghost" onClick={() => setCandidate(null)} className="!py-1.5 !text-xs">No, forget it</GlassButton>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-6 flex justify-between">
              <GlassButton variant="ghost" onClick={() => toggleSaved(product)}>
                {saved ? '💜 Saved' : '🤍 Save product'}
              </GlassButton>
              <GlassButton variant="ghost" onClick={onClose}>Close</GlassButton>
            </div>
          </GlassPanel>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/70 border border-lavender-100 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-ink-faint">{label}</p>
      <p className="text-sm font-medium text-ink">{value}</p>
    </div>
  )
}
