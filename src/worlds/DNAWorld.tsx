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
    if (!highlight) return
    // landmark actions: scroll to the relevant preference, or open its editor
    const keyMap: Record<string, string> = {
      'dna-core': null as unknown as string, // summary card — just scroll
      'dna-style': 'style.style',
      'dna-colour': 'colour.colour',
      'dna-budget': 'budget.max',
      'dna-quality': 'quality.durability',
      'dna-function': 'functionality.lightweight',
      'dna-brand': null as unknown as string,
    }
    const key = keyMap[highlight]
    if (key) {
      const pref = preferences.find((p) => p.key === key)
      if (pref) setEditing(pref)
      else setAddOpen(true)
    }
    if (highlight === 'dna-brand') setAddOpen(true)
    scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight])

  const explicit = preferences.filter((p) => p.source !== 'feedback' || p.status === 'confirmed')
  const pending = preferences.filter((p) => p.status === 'pending')

  const completeness = Math.min(100, Math.round((preferences.length / 8) * 100))

  return (
    <div ref={scrollRef}>
      {/* DNA summary card */}
      <GlassPanel className="mb-4 p-5">
        <div className="flex items-center gap-4">
          <DnaRingSmall value={completeness} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold text-ink">{profile.personalityLabel ?? 'Your Shopping DNA'}</p>
            <p className="text-[11px] font-medium text-ink-soft">Your shopping personality · {completeness}% complete</p>
          </div>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/70">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-violet-400 to-pastel-pink"
            initial={{ width: 0 }}
            animate={{ width: `${completeness}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
      </GlassPanel>

      {/* category crystal summary */}
      {explicit.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          {(['style', 'colour', 'budget', 'quality', 'functionality'] as const)
            .filter((cat) => explicit.some((p) => p.category === cat))
            .map((cat) => {
              const items = explicit.filter((p) => p.category === cat)
              const icon = { style: '💎', colour: '🎨', budget: '💰', quality: '🛡️', functionality: '⚙️', behaviour: '🧭' }[cat]
              return (
                <GlassPanel key={cat} className="p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-faint">{icon} {cat}</p>
                  {items.slice(0, 2).map((p) => (
                    <p key={p.id} className="mt-1 truncate text-xs font-semibold text-ink">
                      {cat === 'colour' ? <ColourSwatch value={String(p.value)} /> : null}
                      {p.value === true ? 'Yes' : cat === 'budget' && p.key.includes('max') ? `up to $${p.value}` : String(p.value)}
                    </p>
                  ))}
                </GlassPanel>
              )
            })}
        </div>
      )}

      <div className="mb-3 flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-faint">All preferences</p>
        <div className="flex gap-1.5">
          <GlassButton variant="ghost" className="!px-2.5 !py-1 !text-[11px]" onClick={() => setAddOpen(!addOpen)}>+ Add</GlassButton>
          {confirmReset ? (
            <>
              <GlassButton variant="danger" className="!px-2.5 !py-1 !text-[11px]" onClick={() => { resetDNA(); setConfirmReset(false) }}>Confirm</GlassButton>
              <GlassButton variant="ghost" className="!px-2.5 !py-1 !text-[11px]" onClick={() => setConfirmReset(false)}>✕</GlassButton>
            </>
          ) : (
            <GlassButton variant="ghost" className="!px-2.5 !py-1 !text-[11px]" onClick={() => setConfirmReset(true)}>Reset</GlassButton>
          )}
        </div>
      </div>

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

function DnaRingSmall({ value, size = 52 }: { value: number; size?: number }) {
  const r = (size - 6) / 2
  const circ = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`DNA ${value}% complete`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="5" />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#8b5cf6" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={circ * (1 - value / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.28} fontWeight="700" fill="#3b2d5c">
        {value}%
      </text>
    </svg>
  )
}

function ColourSwatch({ value }: { value: string }) {
  const map: Record<string, string> = {
    black: '#3a3440', white: '#f5f5f5', neutral: '#d9c9a8', pastel: '#f9cfe8', bright: '#ff9a6a',
  }
  const bg = map[value] ?? '#c4b5fd'
  return <span className="mr-1.5 inline-block h-3 w-3 rounded-full border border-white/80 align-[-1px]" style={{ background: bg }} aria-label={value} />
}
