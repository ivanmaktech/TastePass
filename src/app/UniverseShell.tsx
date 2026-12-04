import type { WorldId } from '../components/3d/UniverseScene'
import { worlds } from '../components/3d/UniverseScene'
import { useTastePass } from '../store/TastePassContext'

export interface LandmarkSelection {
  world: WorldId
  id: string
}

const islandAccent: Record<WorldId, { ring: string; text: string; label: string }> = {
  home: { ring: 'from-lavender-400 to-pastel-pink', text: 'text-lavender-500', label: 'Home' },
  dna: { ring: 'from-violet-400 to-lavender-400', text: 'text-violet-500', label: 'DNA' },
  marketplace: { ring: 'from-amber-300 to-pastel-pink', text: 'text-amber-500', label: 'Market' },
  garden: { ring: 'from-emerald-300 to-pastel-turquoise', text: 'text-emerald-500', label: 'Garden' },
  observatory: { ring: 'from-sky-300 to-lavender-300', text: 'text-sky-500', label: 'Insights' },
}

/**
 * Three-layer glassmorphism shell:
 * 1. background = full-screen 3D archipelago
 * 2. navigation = minimal floating top bar
 * 3. functional = right translucent glass sidebar, only on non-home islands
 */
export function UniverseShell({
  active,
  onNavigate,
  landmark,
  onLandmark,
  onClosePanel,
  children,
}: {
  active: WorldId
  onNavigate: (w: WorldId) => void
  landmark: LandmarkSelection | null
  onLandmark: (l: LandmarkSelection) => void
  onClosePanel: () => void
  children: React.ReactNode
}) {
  const { preferences, profile } = useTastePass()
  const pendingCount = preferences.filter((p) => p.status === 'pending').length
  const confirmed = preferences.filter((p) => p.status === 'confirmed')
  const completeness = Math.min(100, Math.round((confirmed.length / 8) * 100))
  const islandMode = active !== 'home'
  const accent = islandAccent[active]

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#b8dfe0]">
      {/* layer 1: 3D universe */}
      <SceneBridge active={active} onNavigate={onNavigate} onLandmark={onLandmark} />

      {/* ---------- floating top bar (layer 2) ---------- */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between px-6 py-5 max-md:px-3 max-md:pt-2.5 max-md:gap-2">
        {/* logo */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/50 bg-white/45 px-5 py-3 shadow-glass backdrop-blur-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-lavender-400 to-pastel-pink text-3xl shadow-glow">🧬</span>
          <div className="leading-tight">
            <p className="font-display text-xl font-bold text-ink">TastePass</p>
            <p className="text-sm font-medium tracking-wide text-ink-soft">Your World. Your Taste.</p>
          </div>
        </div>

        {/* island nav pills */}
        <nav aria-label="Island navigation" className="pointer-events-auto hidden rounded-2xl border border-white/50 bg-white/40 p-2 shadow-glass backdrop-blur-sm md:flex">
          {worlds.map((w) => {
            const a = islandAccent[w.id]
            return (
              <button
                key={w.id}
                onClick={() => onNavigate(w.id)}
                className={`flex items-center gap-3 rounded-xl px-6 py-3.5 text-lg font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400 ${
                  w.id === active
                    ? `bg-gradient-to-r ${a.ring} text-white shadow-glow`
                    : 'text-ink-soft hover:bg-white/60'
                }`}
              >
                <span aria-hidden className="text-xl">{w.icon}</span>
                <span>{a.label}</span>
              </button>
            )
          })}
        </nav>

        {/* profile + notifications */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            aria-label="Notifications"
            className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-white/50 bg-white/45 shadow-glass max-md:h-10 max-md:w-10 backdrop-blur-sm transition hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
          >
            🔔
            {confirmed.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-pastel-pink ring-1 ring-white" />}
          </button>
          <button
            aria-label="Profile"
            className="flex h-13 items-center gap-3 rounded-2xl border border-white/50 bg-white/45 px-5 shadow-glass backdrop-blur-sm transition hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pastel-turquoise to-sky-300 text-sm font-bold text-white">
              {(profile.name?.[0] ?? 'E').toUpperCase()}
            </span>
            <span className="hidden text-sm font-semibold text-ink sm:block">{profile.name}</span>
          </button>
        </div>
      </header>

      {/* ---------- HOME: DNA ring button (opens the DNA Sanctuary) ---------- */}
      {active === 'home' && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 md:bottom-8">
          <button
            onClick={() => onNavigate('dna')}
            className="pointer-events-auto group flex items-center gap-3 rounded-2xl border border-white/50 bg-white/45 px-6 py-3.5 shadow-glass backdrop-blur-sm transition hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400 max-md:px-3 max-md:py-2 max-md:bottom-[74px] max-md:left-3 max-md:right-20 max-md:z-30"
            aria-label={`Shopping DNA ${completeness}% complete — open DNA Sanctuary`}
          >
            <DnaRing value={completeness} />
            <div className="leading-tight text-left">
              <p className="text-lg font-semibold text-ink">Shopping DNA</p>
              <p className="text-sm text-ink-soft">
                {completeness}% complete{pendingCount > 0 ? ` · ${pendingCount} to review` : ''}
              </p>
            </div>
            <span className="text-lavender-400 transition-transform group-hover:translate-x-0.5">→</span>
          </button>
        </div>
      )}

      {/* ---------- functional glass sidebar (layer 3) ---------- */}
      <aside
        className={`absolute right-4 top-16 bottom-4 z-20 flex max-sm:w-[95vw] flex-col overflow-hidden rounded-3xl border border-white/50 shadow-glass-lg transition-all duration-300 max-md:fixed max-md:inset-x-3 max-md:top-3 max-md:bottom-3 max-md:w-auto max-md:max-w-none max-md:min-w-0 max-md:z-[60] max-md:bg-[#0d111d]/95 max-md:backdrop-blur-xl max-md:border max-md:border-white/15 max-md:rounded-2xl ${
          islandMode ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-[110%] opacity-0'
        }`}
        style={{
          width: 'var(--drawer-w, 39vw)',
          minWidth: 'var(--drawer-min-w, 520px)',
          maxWidth: 'var(--drawer-max-w, 680px)',
          top: 'var(--drawer-top, 4.5rem)',
          bottom: 'var(--drawer-bottom, 1rem)',
          right: 'var(--drawer-right, 1rem)',
          padding: 'var(--drawer-pad, 24px)',
          overflowY: 'auto',
          background: 'rgba(255, 255, 255, 0.88)', // no backdrop-filter over WebGL: 60fps, same frosted look
        }}
        aria-hidden={!islandMode}
      >
        {islandMode && (
          <>
            {/* island header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/50 pb-4">
              <div className="min-w-0">
                <p className={`text-sm font-bold uppercase tracking-[0.22em] ${accent.text}`}>
                  {worlds.find((w) => w.id === active)?.description}
                </p>
                <h2 className="mt-1 truncate font-display font-bold text-ink" style={{ fontSize: '24px', fontWeight: 700 }}>
                  {worlds.find((w) => w.id === active)?.name}
                </h2>
                <p className="mt-1.5 flex items-center gap-2 text-sm font-medium text-ink-soft">
                  {landmark ? (
                    <span className="rounded-full bg-lavender-100/80 px-3 py-1 font-semibold text-lavender-600" style={{ fontSize: '14px' }}>
                      ✦ {landmark.id.replace(/^(dna|mkt|gdn|obs)-/, '').replace(/-/g, ' ')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-3 py-1 text-sm font-semibold text-emerald-600">
                      ● DNA connected
                    </span>
                  )}
                  {confirmed.length} preferences
                </p>
              </div>
              <button
                onClick={onClosePanel}
                aria-label="Close island panel"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/60 text-2xl text-ink-soft transition hover:bg-white hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
              >
                ✕
              </button>
            </div>
            {/* island content */}
            <div className="flex-1 pt-5 leading-relaxed" style={{ overflowY: "auto" }}>{children}</div>
          </>
        )}
      </aside>

      {/* TasteBuddy chat widget — mounted only on Home Island */}
      {active === 'home' && <TasteBuddyWidget />}

      {/* mobile island nav (bottom) */}
      {active === 'home' && (
        <nav aria-label="Island navigation mobile" className="pointer-events-auto absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 gap-1.5 rounded-2xl border border-white/50 bg-white/40 p-1.5 shadow-glass backdrop-blur-sm md:hidden max-md:right-20">
          {worlds.map((w) => {
            const a = islandAccent[w.id]
            return (
              <button
                key={w.id}
                onClick={() => onNavigate(w.id)}
                aria-label={w.name}
                className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl transition ${
                  w.id === active ? `bg-gradient-to-br ${a.ring} shadow-glow` : 'hover:bg-white/60'
                }`}
              >
                {w.icon}
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}

/** Circular DNA completion ring. */
function DnaRing({ value, size = 64 }: { value: number; size?: number }) {
  const r = (size - 6) / 2
  const circ = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Shopping DNA ${value}% complete`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="4" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="url(#dnaGrad)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - value / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
      <defs>
        <linearGradient id="dnaGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#f9a8d4" />
        </linearGradient>
      </defs>
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.26} fontWeight="700" fill="#3b2d5c">
        {value}
      </text>
    </svg>
  )
}

// scene wiring kept in a child so the header stays readable
import { useCallback, useMemo } from 'react'
import { getEvents, getProducts, getSavedProductIds } from '../services/store'
import { matchProduct } from '../features/product-matching/engine'

function SceneBridge({
  active,
  onNavigate,
  onLandmark,
}: {
  active: WorldId
  onNavigate: (w: WorldId) => void
  onLandmark: (l: LandmarkSelection) => void
}) {
  const { preferences } = useTastePass()
  const confirmed = useMemo(() => preferences.filter((p) => p.status === 'confirmed'), [preferences])
  const savedCount = getSavedProductIds().length
  const eventsCount = getEvents().length
  const topScore = useMemo(() => {
    let max = 0
    for (const p of getProducts()) max = Math.max(max, matchProduct(p, confirmed).score)
    return max
  }, [confirmed])
  const summaries = useMemo(
    () => confirmed.map((p) => ({ key: p.key, label: p.label, value: String(p.value) })),
    [confirmed],
  )
  const handleLandmark = useCallback((l: { world: WorldId; id: string }) => onLandmark({ world: l.world, id: l.id }), [onLandmark])
  return (
    <UniverseScene
      active={active}
      onNavigate={onNavigate}
      confirmedCount={confirmed.length}
      preferenceSummaries={summaries}
      savedCount={savedCount}
      eventsCount={eventsCount}
      topScore={topScore}
      onLandmark={handleLandmark}
    />
  )
}

import { UniverseScene } from '../components/3d/UniverseScene'
import { TasteBuddyWidget } from '../components/tastebuddy/TasteBuddyWidget'
