import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Preference } from '../types'
import { newPreference } from '../services/store'
import { useTastePass } from '../store/TastePassContext'
import { Badge, GlassButton, GlassPanel, SectionTitle } from '../components/ui/Glass'

function categoryTone(category: Preference['category']) {
  const map = {
    style: 'lavender',
    colour: 'pink',
    budget: 'gold',
    quality: 'turquoise',
    functionality: 'lavender',
    behaviour: 'grey',
  } as const
  return map[category]
}

function valueDisplay(p: Preference): string {
  if (p.key === 'budget.max' || p.key === 'budget.ideal') return `$${p.value}`
  if (typeof p.value === 'boolean') return p.value ? 'Yes' : 'No'
  return String(p.value)
}

const customOptions = [
  { category: 'style' as const, key: 'style.style', label: 'Preferred style', values: ['minimalist', 'sporty', 'classic', 'casual', 'professional', 'trendy'] },
  { category: 'colour' as const, key: 'colour.colour', label: 'Preferred colour', values: ['black', 'white', 'neutral', 'pastel', 'bright'] },
]

export function DNAWorld({ highlight = null }: { highlight?: string | null }) {
  const { preferences, updatePreference, removePreference, confirmPreference, resetDNA, profile } = useTastePass()
  const [editing, setEditing] = useState<Preference | null>(null)
  const [addOpen, setAddOpen] = useState(highlight === 'dna-style' || highlight === 'dna-colour')
  const [confirmReset, setConfirmReset] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (highlight) scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [highlight])

  const explicit = preferences.filter((p) => p.source !== 'feedback' || p.status === 'confirmed')
  const pending = preferences.filter((p) => p.status === 'pending')

  const completeness = Math.min(100, Math.round((preferences.length / 8) * 100))

  return (
    <div ref={scrollRef} className="px-4 pb-24 pt-6">
      <div className="mb-8 text-center">
        <span className="text-5xl animate-float inline-block">💎</span>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">DNA Sanctuary</h1>
        <p className="mt-1 text-sm text-ink-soft">Every crystal here is a real preference that powers your matching scores.</p>
      </div>

      <GlassPanel className="mb-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-semibold text-ink">
              {profile.personalityLabel ?? 'Your Shopping DNA'}
            </h3>
            <p className="text-sm text-ink-soft">{preferences.length} preference{preferences.length === 1 ? '' : 's'} · {completeness}% complete</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => setAddOpen(!addOpen)}>+ Add</GlassButton>
            {confirmReset ? (
              <>
                <GlassButton variant="danger" className="!px-3 !py-1.5 !text-xs" onClick={() => { resetDNA(); setConfirmReset(false) }}>Confirm reset</GlassButton>
                <GlassButton variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => setConfirmReset(false)}>Cancel</GlassButton>
              </>
            ) : (
              <GlassButton variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => setConfirmReset(true)}>Reset DNA</GlassButton>
            )}
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-lavender-100">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-lavender-400 to-pastel-pink"
            initial={{ width: 0 }}
            animate={{ width: `${completeness}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
      </GlassPanel>

      {addOpen && <AddPreferenceForm onDone={() => setAddOpen(false)} />}

      {pending.length > 0 && (
        <div className="mb-8">
          <SectionTitle subtitle="TasteBuddy learned these from your feedback. Confirm or reject them.">Pending preferences</SectionTitle>
          <div className="grid gap-3 grid-cols-1">
            {pending.map((p) => (
              <GlassPanel key={p.id} className="p-4">
                <div className="flex items-center justify-between">
                  <Badge tone="gold">🤖 Inferred · {Math.round(p.confidence * 100)}% confidence</Badge>
                  <div className="flex gap-2">
                    <GlassButton className="!px-3 !py-1 !text-xs" onClick={() => confirmPreference(p.id)}>Confirm</GlassButton>
                    <GlassButton variant="ghost" className="!px-3 !py-1 !text-xs" onClick={() => removePreference(p.id)}>Reject</GlassButton>
                  </div>
                </div>
                <p className="mt-2 font-medium text-ink">{p.label} = {valueDisplay(p)}</p>
                {p.reason && <p className="mt-1 text-xs text-ink-faint">{p.reason}</p>}
              </GlassPanel>
            ))}
          </div>
        </div>
      )}

      <SectionTitle subtitle="These preferences drive every match score across both marketplaces.">
        Your preferences
      </SectionTitle>
      {explicit.length === 0 ? (
        <GlassPanel className="p-8 text-center text-sm text-ink-soft">
          No preferences yet. Take the onboarding quiz on the Home Island, or give feedback on products to grow your DNA.
        </GlassPanel>
      ) : (
        <div className="grid gap-3 grid-cols-1">
          {explicit.map((p) => (
            <motion.div key={p.id} layout>
              <GlassPanel hover className="h-full p-4">
                <div className="flex items-center justify-between">
                  <Badge tone={categoryTone(p.category)}>{p.category}</Badge>
                  <span className="text-xs text-ink-faint">
                    {p.source === 'feedback' ? '🤖 learned' : p.source === 'quiz' ? '📋 quiz' : '✋ you'}
                  </span>
                </div>
                <p className="mt-2 font-medium text-ink">{p.label}</p>
                <p className="text-lg font-display font-semibold text-lavender-600">{valueDisplay(p)}</p>
                {p.reason && <p className="mt-1 line-clamp-2 text-xs text-ink-faint">{p.reason}</p>}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[10px] text-ink-faint">
                    Priority
                    <input
                      type="range" min="0.1" max="1" step="0.1" value={p.weight}
                      onChange={(e) => updatePreference({ ...p, weight: Number(e.target.value) })}
                      className="w-24 accent-lavender-500"
                      aria-label={`Priority for ${p.label}`}
                    />
                  </label>
                  <div className="flex gap-1">
                    <GlassButton variant="ghost" className="!px-2.5 !py-1 !text-xs" onClick={() => setEditing(p)}>Edit</GlassButton>
                    <GlassButton variant="danger" className="!px-2.5 !py-1 !text-xs" onClick={() => removePreference(p.id)}>✕</GlassButton>
                  </div>
                </div>
              </GlassPanel>
            </motion.div>
          ))}
        </div>
      )}

      {editing && <EditModal pref={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function EditModal({ pref, onClose }: { pref: Preference; onClose: () => void }) {
  const { updatePreference } = useTastePass()
  const [value, setValue] = useState(typeof pref.value === 'boolean' ? String(pref.value) : String(pref.value))
  const [label, setLabel] = useState(pref.label)

  const save = () => {
    let parsed: string | number | boolean = value
    if (pref.key.startsWith('budget.')) parsed = Number(value)
    if (pref.value === true || pref.value === false) parsed = value === 'true'
    updatePreference({ ...pref, label, value: parsed })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-lavender-600/20 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true">
      <GlassPanel className="w-full max-w-sm p-6" >
        <div onClick={(e) => e.stopPropagation()}>
          <h3 className="font-display text-lg font-semibold text-ink">Edit preference</h3>
          <label className="mt-4 block text-xs font-medium text-ink-soft">Label
            <input value={label} onChange={(e) => setLabel(e.target.value)}
              className="mt-1 w-full rounded-xl border border-lavender-200 bg-white/80 px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-lavender-400" />
          </label>
          <label className="mt-3 block text-xs font-medium text-ink-soft">Value
            <input value={value} onChange={(e) => setValue(e.target.value)}
              className="mt-1 w-full rounded-xl border border-lavender-200 bg-white/80 px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-lavender-400" />
          </label>
          <div className="mt-5 flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={onClose}>Cancel</GlassButton>
            <GlassButton onClick={save}>Save</GlassButton>
          </div>
        </div>
      </GlassPanel>
    </div>
  )
}

function AddPreferenceForm({ onDone }: { onDone: () => void }) {
  const { addPreference } = useTastePass()
  const [optIdx, setOptIdx] = useState(0)
  const [value, setValue] = useState(customOptions[0].values[0])

  return (
    <GlassPanel className="mb-8 p-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-ink-soft">Attribute
          <select
            value={optIdx}
            onChange={(e) => { setOptIdx(Number(e.target.value)); setValue(customOptions[Number(e.target.value)].values[0]) }}
            className="mt-1 block rounded-xl border border-lavender-200 bg-white/80 px-3 py-2 text-sm"
          >
            {customOptions.map((o, i) => <option key={o.key} value={i}>{o.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-ink-soft">Value
          <select value={value} onChange={(e) => setValue(e.target.value)} className="mt-1 block rounded-xl border border-lavender-200 bg-white/80 px-3 py-2 text-sm">
            {customOptions[optIdx].values.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <GlassButton
          onClick={() => {
            const o = customOptions[optIdx]
            addPreference(newPreference({
              category: o.category, key: o.key, label: `${o.label}: ${value}`, value,
              source: 'user', confidence: 1, weight: 0.7, status: 'confirmed',
            }))
            onDone()
          }}
        >
          Add preference
        </GlassButton>
      </div>
    </GlassPanel>
  )
}
