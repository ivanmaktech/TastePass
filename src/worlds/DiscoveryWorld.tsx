import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Preference } from '../types'
import { useTastePass } from '../store/TastePassContext'
import { Badge, GlassButton, GlassPanel } from '../components/ui/Glass'

// Every visual object maps 1:1 to a stored learned preference.
// Nothing decorative is shown as a preference (PRD 4.2 World D).

const visuals = ['🌸', '🌿', '🌳', '🪷', '🍃', '🦋', '🌷', '🌱', '✨', '🌺', '🌾', '🍀']

export function DiscoveryWorld({ highlight = null }: { highlight?: string | null }) {
  const { preferences, removePreference, confirmPreference } = useTastePass()
  const [selected, setSelected] = useState<Preference | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (highlight) {
      // gdn-tree / gdn-review → scroll to pending confirmations
      const container = containerRef.current
      if (highlight === 'gdn-tree' || highlight === 'gdn-review' || highlight === 'gdn-evidence') {
        const pendingSection = document.querySelector('[data-pending-section]')
        pendingSection?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      container?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [highlight])

  const learned = preferences.filter((p) => p.source === 'feedback')

  return (
    <div ref={containerRef}>
      {learned.length === 0 ? (
        <GlassPanel className="p-8 text-center">
          <span className="text-4xl">🌱</span>
          <p className="mt-3 text-sm font-medium text-ink">Your preferences are growing</p>
          <p className="mt-2 text-xs text-ink-soft">
            Give TasteBuddy feedback on products — "too bulky", "wrong colour", "I like this" —
            and flowers will bloom for each learned preference.
          </p>
          <div className="mt-4 text-3xl opacity-30 animate-pulse-soft">🌱 🌱 🌱</div>
        </GlassPanel>
      ) : (
        <>
          <p data-pending-section className="mb-3 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-faint">
            Your garden · {learned.length} discovered
          </p>
          <div className="grid gap-3 grid-cols-1">
            {learned.map((p, i) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-white/60 bg-gradient-to-br from-white/70 to-emerald-50/60 p-4 shadow-glass backdrop-blur-xl"
              >
                <button
                  onClick={() => setSelected(p)}
                  className="flex w-full items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 rounded-2xl"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-white/80 text-2xl animate-float-slow" style={{ animationDelay: `${i * 0.5}s` }}>
                    {visuals[i % visuals.length]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{p.label}</span>
                    <span className="mt-0.5 block text-[11px] text-ink-soft">
                      {p.status === 'pending' ? '⏳ Awaiting confirmation' : `💎 Confirmed · ${Math.round(p.confidence * 100)}% confidence`}
                    </span>
                  </span>
                  <span className="text-ink-faint">›</span>
                </button>

                {/* evidence + confirm/reject inline for pending */}
                {p.status === 'pending' && (
                  <div className="mt-3 rounded-2xl bg-white/60 p-3">
                    <p className="text-[11px] font-semibold text-ink">Why did we suggest this?</p>
                    {p.reason && <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">• {p.reason}</p>}
                    <div className="mt-2.5 flex gap-2">
                      <GlassButton className="!py-1.5 !text-[11px] !bg-gradient-to-r !from-emerald-400 !to-emerald-300 !text-white !shadow-glow" onClick={() => confirmPreference(p.id)}>
                        ✓ Confirm preference
                      </GlassButton>
                      <GlassButton variant="ghost" className="!py-1.5 !text-[11px]" onClick={() => removePreference(p.id)}>
                        ✕ Not my preference
                      </GlassButton>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </>
      )}

      {selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-lavender-600/20 p-4 backdrop-blur-sm" onClick={() => setSelected(null)} role="dialog" aria-modal="true">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <GlassPanel className="p-6">
              <div className="text-center">
                <span className="text-5xl">{visuals[learned.findIndex((l) => l.id === selected.id) % visuals.length]}</span>
                <h3 className="mt-2 font-display text-xl font-semibold text-ink">{selected.label}</h3>
                <Badge tone="gold">Inferred preference</Badge>
              </div>
              <dl className="mt-5 space-y-2 text-sm">
                <Row label="Category" value={selected.category} />
                <Row label="Value" value={String(selected.value)} />
                <Row label="Source" value={selected.source} />
                <Row label="Confidence" value={`${Math.round(selected.confidence * 100)}%`} />
                <Row label="Discovered" value={new Date(selected.createdAt).toLocaleDateString()} />
                {selected.reason && <Row label="Why" value={selected.reason} />}
              </dl>
              <div className="mt-6 flex justify-end gap-2">
                {selected.status === 'pending' && (
                  <GlassButton onClick={() => { confirmPreference(selected.id); setSelected(null) }}>Confirm</GlassButton>
                )}
                <GlassButton variant="danger" onClick={() => { removePreference(selected.id); setSelected(null) }}>Remove</GlassButton>
                <GlassButton variant="ghost" onClick={() => setSelected(null)}>Close</GlassButton>
              </div>
            </GlassPanel>
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-lavender-100 pb-1.5">
      <dt className="text-ink-faint">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  )
}
