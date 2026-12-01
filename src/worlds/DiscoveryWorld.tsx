import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Preference } from '../types'
import { useTastePass } from '../store/TastePassContext'
import { Badge, GlassButton, GlassPanel, SectionTitle } from '../components/ui/Glass'

// Every visual object maps 1:1 to a stored learned preference.
// Nothing decorative is shown as a preference (PRD 4.2 World D).

const visuals = ['🌸', '🌿', '🌳', '🪷', '🍃', '🦋', '🌷', '🌱', '✨', '🌺', '🌾', '🍀']

export function DiscoveryWorld({ highlight = null }: { highlight?: string | null }) {
  const { preferences, removePreference, confirmPreference } = useTastePass()
  const [selected, setSelected] = useState<Preference | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (highlight) containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [highlight])

  const learned = preferences.filter((p) => p.source === 'feedback')

  return (
    <div ref={containerRef} className="mx-auto max-w-5xl px-4 pb-24 pt-8">
      <div className="mb-8 text-center">
        <span className="text-5xl animate-float inline-block">🌸</span>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">Discovery Garden</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Each bloom is a preference TasteBuddy learned from your feedback. Nothing grows here without real data.
        </p>
      </div>

      {learned.length === 0 ? (
        <GlassPanel className="mx-auto max-w-lg p-10 text-center">
          <span className="text-5xl">🌱</span>
          <p className="mt-4 text-sm text-ink-soft">
            Your garden is still a seedling. Give TasteBuddy feedback on products in the Marketplace Realm —
            like "too bulky" or "wrong colour" — and flowers will grow for each learned preference.
          </p>
          <div className="mt-4 text-4xl opacity-30 animate-pulse-soft">🌱 🌱 🌱</div>
        </GlassPanel>
      ) : (
        <>
          <SectionTitle subtitle={`${learned.length} discovered preference${learned.length === 1 ? '' : 's'}`}>Your garden</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {learned.map((p, i) => (
              <motion.button
                key={p.id}
                layout
                whileHover={{ y: -4, scale: 1.03 }}
                onClick={() => setSelected(p)}
                className="rounded-3xl border border-white/60 bg-gradient-to-b from-white/60 to-lavender-100/60 p-6 text-center shadow-glass backdrop-blur-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500"
              >
                <span className="block text-4xl animate-float-slow" style={{ animationDelay: `${i * 0.5}s` }}>
                  {visuals[i % visuals.length]}
                </span>
                <span className="mt-3 block text-sm font-medium text-ink">{p.label}</span>
                <span className="mt-1 block text-xs text-ink-faint">{p.status === 'pending' ? '⏳ pending' : `💎 ${Math.round(p.confidence * 100)}% confidence`}</span>
              </motion.button>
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
