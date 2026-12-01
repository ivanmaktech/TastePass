import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { WorldId } from '../components/3d/UniverseScene'
import { worlds } from '../components/3d/UniverseScene'
import { useTastePass } from '../store/TastePassContext'
import { getEvents, getProducts } from '../services/store'
import { matchProduct } from '../features/product-matching/engine'

export interface LandmarkSelection {
  world: WorldId
  id: string
}

const landmarkTitles: Record<string, string> = {
  'dna-core': 'Shopping DNA Core',
  'dna-style': 'Style Pavilion',
  'dna-colour': 'Colour Garden',
  'dna-budget': 'Budget Tower',
  'dna-quality': 'Quality Forge',
  'dna-function': 'Functionality Workshop',
  'dna-brand': 'Brand Library',
  'mkt-plaza': 'Grand Marketplace',
  'mkt-shopee': 'Shopee Trading Hall',
  'mkt-lazada': 'Lazada Shopping Palace',
  'mkt-match': 'Match Tower',
  'mkt-compare': 'Comparison Hall',
  'mkt-vault': 'Favourite Vault',
  'mkt-gallery': 'Product Gallery',
  'gdn-tree': 'Learning Tree',
  'gdn-style': 'Style Meadow',
  'gdn-colour': 'Penang Colour Cove',
  'gdn-func': 'Functionality Forest',
  'gdn-evidence': 'Evidence Library',
  'gdn-review': 'Preference Review',
  'obs-dome': 'Grand Observatory',
  'obs-constellation': 'Shopping Constellation',
  'obs-budget': 'Budget Telescope',
  'obs-style': 'Style Gallery',
  'obs-colour': 'Colour Observatory',
  'obs-radar': 'Marketplace Radar',
  'obs-timeline': 'Learning Timeline',
  'obs-saved': 'Saved Archive',
}

const worldNum: Record<WorldId, string> = {
  home: '01',
  dna: '02',
  marketplace: '03',
  garden: '04',
  observatory: '05',
}

const worldTopics: Record<WorldId, { title: string; sub: string; count: number }> = {
  home: { title: 'Home Island', sub: 'Your personal hub', count: 1 },
  dna: { title: 'DNA Sanctuary', sub: 'Your shopping identity', count: 7 },
  marketplace: { title: 'Marketplace Realm', sub: 'Where you shop', count: 14 },
  garden: { title: 'Discovery Garden', sub: 'Where TastePass learns', count: 6 },
  observatory: { title: 'Insight Observatory', sub: 'Where you understand yourself', count: 8 },
}

/**
 * Reference-style chrome: FUTURE SOON-style logo, top toolbar pills, and the
 * cream "index" sidebar with serif italic numerals.
 */
export function UniverseShell({
  active,
  onNavigate,
  landmark,
  onLandmark,
  onClearLandmark,
  children,
}: {
  active: WorldId
  onNavigate: (w: WorldId) => void
  landmark: LandmarkSelection | null
  onLandmark: (l: LandmarkSelection) => void
  onClearLandmark: () => void
  children: React.ReactNode
}) {
  const { preferences } = useTastePass()
  const confirmed = preferences.filter((p) => p.status === 'confirmed')
  const pendingCount = preferences.filter((p) => p.status === 'pending').length
  const savedCount = getSavedIdsSafe()
  const eventsCount = getEvents().length
  const topScore = (() => {
    const products = getProducts()
    let max = 0
    for (const p of products) max = Math.max(max, matchProduct(p, confirmed).score)
    return max
  })()

  const [tab, setTab] = useState<'topics' | 'activity'>('topics')
  const [query, setQuery] = useState('')
  const topic = worldTopics[active]

  const filteredWorlds = worlds.filter(
    (w) => query === '' || w.name.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#a8d8e0]">
      {/* 3D canvas */}
      <UniverseScene
        active={active}
        onNavigate={onNavigate}
        confirmedCount={confirmed.length}
        preferenceSummaries={confirmed.map((p) => ({ key: p.key, label: p.label, value: String(p.value) }))}
        savedCount={savedCount}
        eventsCount={eventsCount}
        topScore={topScore}
        onLandmark={(l) => onLandmark({ world: l.world, id: l.id })}
      />

      {/* ---------- Logo box (top-left) ---------- */}
      <div className="absolute left-6 top-6 z-30 flex items-stretch overflow-hidden rounded-2xl bg-[#f7f2e8] shadow-[0_8px_24px_rgba(58,52,64,0.15)]">
        <div className="flex flex-col justify-center bg-[#e2604f] px-5 py-3">
          <span className="font-display text-2xl font-bold leading-[0.95] tracking-tight text-white">
            TASTE
            <br />
            PASS.
          </span>
        </div>
        <div className="flex flex-col justify-center px-4 py-3">
          <span className="font-display text-lg font-bold leading-tight text-[#3a3440]">Shop 順起來</span>
          <span className="mt-0.5 text-[11px] font-semibold tracking-[0.2em] text-[#e2604f]">
            PASS <span className="text-[#3a3440]">SHOPPING UNIVERSE</span>
          </span>
        </div>
      </div>

      {/* ---------- Toolbar pill (top-center) ---------- */}
      <div className="absolute left-1/2 top-6 z-30 hidden -translate-x-1/2 md:block">
        <div className="flex items-center gap-1 rounded-full bg-[#f7f2e8]/95 px-3 py-2 shadow-[0_8px_24px_rgba(58,52,64,0.15)] backdrop-blur">
          {worlds.map((w) => (
            <button
              key={w.id}
              onClick={() => onNavigate(w.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e2604f] ${
                w.id === active
                  ? 'bg-[#3a3440] text-[#f7f2e8]'
                  : 'text-[#3a3440] hover:bg-[#3a3440]/8'
              }`}
            >
              <span aria-hidden>{w.icon}</span>
              <span>{w.name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 flex justify-center">
          <div className="flex items-center gap-1 rounded-full bg-white/85 px-2 py-1.5 shadow-[0_4px_14px_rgba(58,52,64,0.12)] backdrop-blur">
            <IconBtn label="Reset view" onClick={() => onNavigate(active)}>⟲</IconBtn>
            <IconBtn label="TasteBuddy chat" onClick={() => {
              const btn = document.querySelector('[aria-label="Open TasteBuddy chat"], [aria-label="Close TasteBuddy chat"]') as HTMLButtonElement | null
              btn?.click()
            }}>🤖</IconBtn>
            <IconBtn label="Onboarding quiz">
              <Link to="/onboarding" className="block h-full w-full leading-[1.6rem]">🧬</Link>
            </IconBtn>
          </div>
        </div>
      </div>

      {/* ---------- landmark banner ---------- */}
      {landmark && (
        <div className="absolute left-1/2 top-28 z-30 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-full bg-[#3a3440] px-4 py-2 text-sm font-semibold text-[#f7f2e8] shadow-lg">
            <span className="text-[#e8935a]">✦</span> {landmarkTitles[landmark.id] ?? landmark.id}
            <button onClick={onClearLandmark} className="ml-1 rounded-full bg-white/15 px-1.5 hover:bg-white/30" aria-label="Clear landmark selection">✕</button>
          </div>
        </div>
      )}

      {/* ---------- cream index sidebar (right) ---------- */}
      <aside className="absolute bottom-0 right-0 top-0 z-20 flex w-[380px] max-w-[92vw] flex-col overflow-hidden bg-[#faf6ec] shadow-[-8px_0_32px_rgba(58,52,64,0.12)]">
        {/* header */}
        <div className="border-b border-[#3a3440]/10 px-7 pb-5 pt-7">
          <p className="text-[11px] font-bold tracking-[0.25em] text-[#e2604f]">
            THE SHOPPING INDEX
          </p>
          <h2 className="mt-2 font-display text-[26px] font-bold leading-snug text-[#3a3440]">
            {topic.title}。
          </h2>
          <p className="mt-2 text-sm text-[#3a3440]/70">
            {confirmed.length + pendingCount} preferences / {eventsCount} activity
            <br />
            Pick a topic, walk its city district.
          </p>
        </div>

        {/* quiz card */}
        <div className="px-5 pt-4">
          <Link to="/onboarding" className="block rounded-2xl border border-[#3a3440]/12 bg-white px-5 py-4 transition hover:border-[#e2604f]/40 hover:shadow-md">
            <p className="font-semibold text-[#3a3440]">你是 Shopper 哪一種人？</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-[#3a3440]/60">
              Seven questions — see how your Shopping DNA fits
              <span className="text-[#e2604f]">›</span>
            </p>
          </Link>
        </div>

        {/* search */}
        <div className="px-5 pt-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search islands, landmarks..."
            className="w-full rounded-xl border border-[#3a3440]/12 bg-white px-4 py-3 text-sm text-[#3a3440] placeholder:text-[#3a3440]/40 focus:border-[#e2604f]/50 focus:outline-none"
          />
        </div>

        {/* tabs */}
        <div className="flex gap-2 px-5 pt-3">
          <button
            onClick={() => setTab('topics')}
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === 'topics' ? 'bg-[#2b2536] text-[#f7f2e8]' : 'border border-[#3a3440]/12 bg-white text-[#3a3440]'
            }`}
          >
            Islands
          </button>
          <button
            onClick={() => setTab('activity')}
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === 'activity' ? 'bg-[#2b2536] text-[#f7f2e8]' : 'border border-[#3a3440]/12 bg-white text-[#3a3440]'
            }`}
          >
            Activity {eventsCount > 0 ? eventsCount : ''}
          </button>
        </div>

        {/* list */}
        <div className="mt-2 flex-1 overflow-y-auto px-5 pb-8">
          {tab === 'topics' ? (
            <ul className="divide-y divide-[#3a3440]/8">
              {filteredWorlds.map((w) => {
                const t = worldTopics[w.id]
                return (
                  <li key={w.id}>
                    <button
                      onClick={() => onNavigate(w.id)}
                      className={`group flex w-full items-center gap-4 py-4 text-left transition ${
                        w.id === active ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span className={`font-display text-xl font-bold italic ${w.id === active ? 'text-[#e2604f]' : 'text-[#3a3440]/35'}`}>
                        {String(Number(worldNum[w.id])).padStart(2, '0')}
                      </span>
                      <span className={`flex-1 text-[15px] font-semibold ${w.id === active ? 'text-[#e2604f]' : 'text-[#3a3440]'}`}>
                        {t.title}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-[#3a3440]/50">
                        {t.count}
                        <span className="text-[#e2604f] opacity-0 transition group-hover:opacity-100">↗</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <ul className="divide-y divide-[#3a3440]/8">
              {[...getEvents()].sort((a, b) => b.timestamp - a.timestamp).slice(0, 12).map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-3">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#e2604f]" />
                  <span className="flex-1 text-sm text-[#3a3440]">{e.label}</span>
                  <span className="text-[11px] text-[#3a3440]/45">
                    {new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </li>
              ))}
              {eventsCount === 0 && (
                <li className="py-6 text-sm text-[#3a3440]/50">No activity yet — go shopping!</li>
              )}
            </ul>
          )}
        </div>
      </aside>

      {/* functional panel (world content) — left side card when landmark panel active */}
      {active !== 'home' && (
        <div className="absolute bottom-6 left-6 top-44 z-10 w-[min(88vw,420px)] overflow-hidden">
          <div className="h-full overflow-y-auto rounded-3xl border border-white/70 bg-[#faf6ec]/92 shadow-[0_12px_40px_rgba(58,52,64,0.18)] backdrop-blur-xl">
            {children}
          </div>
        </div>
      )}

      {active === 'home' && !landmark && (
        <div className="pointer-events-none absolute bottom-7 left-1/2 z-10 -translate-x-1/2">
          <div className="rounded-full bg-[#3a3440]/85 px-5 py-2.5 text-sm text-[#f7f2e8] shadow-lg backdrop-blur">
            🤖 Click a gateway or numbered landmark. Drag to orbit · scroll to zoom.
          </div>
        </div>
      )}
    </div>
  )
}

function IconBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick?: () => void }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-full text-base text-[#3a3440] transition hover:bg-[#3a3440]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e2604f]"
    >
      {children}
    </button>
  )
}

function getSavedIdsSafe(): number {
  try {
    const raw = localStorage.getItem('tastepass.saved')
    return raw ? (JSON.parse(raw) as string[]).length : 0
  } catch {
    return 0
  }
}

import { UniverseScene } from '../components/3d/UniverseScene'
