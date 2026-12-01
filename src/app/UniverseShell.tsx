import { Suspense } from 'react'
import { Link } from 'react-router-dom'
import { UniverseScene } from '../components/3d/UniverseScene'
import type { LandmarkInfo, WorldId } from '../components/3d/UniverseScene'
import { worlds } from '../components/3d/UniverseScene'
import { useTastePass } from '../store/TastePassContext'
import { getEvents, getProducts } from '../services/store'
import { matchProduct } from '../features/product-matching/engine'

export interface LandmarkSelection {
  world: WorldId
  id: string
}

const landmarkTitles: Record<string, string> = {
  'dna-core': '💎 Shopping DNA Core — your profile powers everything',
  'dna-style': '💜 Style Pavilion — set your preferred style',
  'dna-colour': '🎨 Colour Garden — pick colours you love',
  'dna-budget': '💰 Budget Tower — set your spending range',
  'dna-quality': '🛡️ Quality Forge — durability preferences',
  'dna-function': '⚙️ Functionality Workshop — what matters day-to-day',
  'dna-brand': '📚 Brand Library — manage saved brands',
  'mkt-plaza': '🏆 Grand Marketplace Plaza',
  'mkt-shopee': '🛍️ Shopee Trading Hall — Aurora Market catalogue',
  'mkt-lazada': '🏪 Lazada Shopping Palace — Nova Bazaar catalogue',
  'mkt-match': '🎯 Match Tower — your top matches',
  'mkt-compare': '⚖️ Comparison Hall — pick two products to compare',
  'mkt-vault': '💜 Favourite Vault — your saved products',
  'mkt-gallery': '🖼️ Product Gallery — browse the catalogue',
  'gdn-tree': '🌳 Learning Tree — grows with every confirmed preference',
  'gdn-style': '🌷 Style Meadow — style preferences as flowers',
  'gdn-colour': '🎨 Colour Pond — colour preferences as floating orbs',
  'gdn-func': '🌲 Functionality Forest — functional preferences as trees',
  'gdn-evidence': '📖 Evidence Library — why TasteBuddy learned each preference',
  'gdn-review': '⛲ Preference Review — confirm or remove learned preferences',
  'obs-dome': '🔭 Grand Observatory',
  'obs-constellation': '✨ Shopping Constellation — your preference identity map',
  'obs-budget': '💰 Budget Telescope — spending patterns',
  'obs-style': '👗 Style Gallery — style breakdown',
  'obs-colour': '🎨 Colour Observatory — colour breakdown',
  'obs-radar': '📡 Marketplace Radar — cross-marketplace activity',
  'obs-timeline': '⏱️ Learning Timeline — recent learning events',
  'obs-saved': '📦 Saved Product Archive — products you saved',
}

/**
 * 3D shell: renders the universe canvas full-screen and slides functional
 * 2D glass panels over the active island (PRD 4.4 — 3D navigates, HTML works).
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
  const summaries = confirmed.map((p) => ({ key: p.key, label: p.label, value: String(p.value) }))
  const savedCount = getSavedIdsSafe()
  const eventsCount = getEvents().length
  const topScore = (() => {
    const products = getProducts()
    let max = 0
    for (const p of products) max = Math.max(max, matchProduct(p, confirmed).score)
    return max
  })()

  const world = worlds.find((w) => w.id === active)!

  return (
    <div className="relative h-screen w-full overflow-hidden">
      <Suspense fallback={<div className="absolute inset-0 bg-universe" />}>
        <UniverseScene
          active={active}
          onNavigate={onNavigate}
          confirmedCount={confirmed.length}
          preferenceSummaries={summaries}
          savedCount={savedCount}
          eventsCount={eventsCount}
          topScore={topScore}
          onLandmark={(l: LandmarkInfo) => onLandmark({ world: l.world, id: l.id })}
        />
      </Suspense>

      {/* World title + island switcher (top-left) */}
      <div className="pointer-events-none absolute left-4 top-4 z-20 flex max-w-[calc(100vw-2rem)] flex-col gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/60 bg-white/60 px-4 py-2.5 shadow-glass backdrop-blur-xl">
          <span className="text-2xl">{world.icon}</span>
          <div>
            <p className="font-display text-base font-bold leading-tight text-ink">{world.name}</p>
            <p className="text-[11px] text-ink-soft">{world.description}</p>
          </div>
        </div>
        <div className="pointer-events-auto flex flex-wrap gap-1.5">
          {worlds.map((w) => (
            <button
              key={w.id}
              onClick={() => onNavigate(w.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur-xl transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 ${
                w.id === active
                  ? 'bg-gradient-to-r from-lavender-500 to-lavender-400 text-white shadow-glow'
                  : 'border border-white/60 bg-white/55 text-ink-soft hover:bg-white/90'
              }`}
            >
              {w.icon} {w.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Home button (return to archipelago overview) */}
      {active !== 'home' && (
        <div className="pointer-events-auto absolute right-4 top-4 z-20 flex gap-2">
          <button
            onClick={() => onNavigate('home')}
            className="rounded-full border border-white/60 bg-white/60 px-4 py-1.5 text-xs font-semibold text-ink shadow-glass backdrop-blur-xl transition hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500"
          >
            🏝️ Home
          </button>
          <Link to="/onboarding" className="hidden sm:block">
            <span className="rounded-full border border-white/60 bg-white/60 px-4 py-1.5 text-xs font-semibold text-ink shadow-glass backdrop-blur-xl transition hover:bg-white/90">
              🧬 Quiz
            </span>
          </Link>
        </div>
      )}

      {/* landmark banner */}
      {landmark && (
        <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-gradient-to-r from-lavender-500 to-lavender-400 px-4 py-1.5 text-xs font-semibold text-white shadow-glow">
            {landmarkTitles[landmark.id] ?? landmark.id}
            <button onClick={onClearLandmark} className="ml-1 rounded-full bg-white/25 px-1.5 hover:bg-white/40" aria-label="Clear landmark selection">✕</button>
          </div>
        </div>
      )}

      {/* Functional 2D panel: slides in from the right for non-home worlds */}
      {active !== 'home' && (
        <div className="absolute inset-x-0 bottom-0 top-28 z-10 pointer-events-none sm:inset-y-4 sm:left-auto sm:right-4 sm:bottom-24 sm:top-24 sm:w-[min(92vw,460px)]">
          <div className="pointer-events-auto h-full overflow-y-auto rounded-3xl border border-white/60 bg-white/70 shadow-glass-lg backdrop-blur-2xl sm:p-1">
            {children}
          </div>
        </div>
      )}

      {active === 'home' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex justify-center px-4">
          <div className="rounded-2xl border border-white/60 bg-white/60 px-5 py-2.5 text-center text-sm text-ink-soft shadow-glass backdrop-blur-xl">
            🤖 Click a gateway to travel, or an island label. Drag to orbit, scroll to zoom.
          </div>
        </div>
      )}
    </div>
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
