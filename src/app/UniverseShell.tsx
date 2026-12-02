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
  const confirmed = preferences.filter((p) => p.status === 'confirmed')
  const completeness = Math.min(100, Math.round((confirmed.length / 8) * 100))
  const islandMode = active !== 'home'
  const accent = islandAccent[active]

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#b8dfe0]">
      {/* layer 1: 3D universe */}
      <SceneBridge active={active} onNavigate={onNavigate} onLandmark={onLandmark} />

      {/* ---------- floating top bar (layer 2) ---------- */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between px-6 py-5">
        {/* logo */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/50 bg-white/45 px-4 py-2.5 shadow-glass backdrop-blur-xl">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-lavender-400 to-pastel-pink text-lg shadow-glow">🧬</span>
          <div className="leading-tight">
            <p className="font-display text-base font-bold text-ink">TastePass</p>
            <p className="text-[10px] font-medium tracking-wide text-ink-soft">Your World. Your Taste.</p>
          </div>
        </div>

        {/* island nav pills */}
        <nav aria-label="Island navigation" className="pointer-events-auto hidden rounded-2xl border border-white/50 bg-white/40 p-1.5 shadow-glass backdrop-blur-xl md:flex">
          {worlds.map((w) => {
            const a = islandAccent[w.id]
            return (
              <button
                key={w.id}
                onClick={() => onNavigate(w.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400 ${
                  w.id === active
                    ? `bg-gradient-to-r ${a.ring} text-white shadow-glow`
                    : 'text-ink-soft hover:bg-white/60'
                }`}
              >
                <span aria-hidden>{w.icon}</span>
                <span>{a.label}</span>
              </button>
            )
          })}
        </nav>

        {/* profile + notifications */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-white/50 bg-white/45 shadow-glass backdrop-blur-xl transition hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
          >
            🔔
            {confirmed.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-pastel-pink ring-1 ring-white" />}
          </button>
          <button
            aria-label="Profile"
            className="flex h-10 items-center gap-2 rounded-2xl border border-white/50 bg-white/45 px-3 shadow-glass backdrop-blur-xl transition hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-pastel-turquoise to-sky-300 text-xs font-bold text-white">
              {(profile.name?.[0] ?? 'E').toUpperCase()}
            </span>
            <span className="hidden text-xs font-semibold text-ink sm:block">{profile.name}</span>
          </button>
        </div>
      </header>

      {/* ---------- HOME: hero welcome + DNA ring + TasteBuddy greeting ---------- */}
      {active === 'home' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-5 px-6 pb-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-ink-soft">Welcome to your universe ✨</p>
          <h1 className="text-center font-display text-4xl font-bold text-ink drop-shadow-[0_2px_8px_rgba(59,45,92,0.15)] sm:text-5xl">
            Your World. Your Taste.
            <span className="block bg-gradient-to-r from-lavender-500 via-pastel-pink to-pastel-turquoise bg-clip-text text-transparent">Your Universe.</span>
          </h1>
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
            {/* DNA completion indicator */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/45 px-5 py-3 shadow-glass backdrop-blur-xl">
              <DnaRing value={completeness} />
              <div className="leading-tight">
                <p className="text-xs font-semibold text-ink">Shopping DNA</p>
                <p className="text-[11px] text-ink-soft">{completeness}% complete</p>
              </div>
            </div>
            {/* quick nav */}
            <div className="flex gap-1.5 rounded-2xl border border-white/50 bg-white/40 p-1.5 shadow-glass backdrop-blur-xl">
              {worlds.filter((w) => w.id !== 'home').map((w) => {
                const a = islandAccent[w.id]
                return (
                  <button
                    key={w.id}
                    onClick={() => onNavigate(w.id)}
                    className={`rounded-xl bg-gradient-to-r ${a.ring} px-3 py-2 text-xs font-semibold text-white shadow-glow transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400`}
                  >
                    {w.icon} {a.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ---------- functional glass sidebar (layer 3) ---------- */}
      <aside
        className={`absolute bottom-4 right-4 top-20 z-20 flex w-[400px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-white/50 bg-white/55 shadow-glass-lg backdrop-blur-2xl transition-all duration-300 ${
          islandMode ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-[110%] opacity-0'
        }`}
        aria-hidden={!islandMode}
      >
        {islandMode && (
          <>
            {/* island header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/50 px-6 pb-4 pt-5">
              <div className="min-w-0">
                <p className={`text-[10px] font-bold uppercase tracking-[0.25em] ${accent.text}`}>
                  {worlds.find((w) => w.id === active)?.description}
                </p>
                <h2 className="mt-1 truncate font-display text-2xl font-bold text-ink">
                  {worlds.find((w) => w.id === active)?.name}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-ink-soft">
                  {landmark ? (
                    <span className="rounded-full bg-lavender-100/80 px-2 py-0.5 text-[10px] font-semibold text-lavender-600">
                      ✦ {landmark.id.replace(/^(dna|mkt|gdn|obs)-/, '').replace(/-/g, ' ')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                      ● DNA connected
                    </span>
                  )}
                  {confirmed.length} preferences
                </p>
              </div>
              <button
                onClick={onClosePanel}
                aria-label="Close island panel"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/60 text-lg text-ink-soft transition hover:bg-white hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
              >
                ✕
              </button>
            </div>
            {/* island content */}
            <div className="flex-1 overflow-y-auto px-5 pb-5 pt-4">{children}</div>
          </>
        )}
      </aside>

      <TasteBuddyWidget />

      {/* mobile island nav (bottom) */}
      {active === 'home' && (
        <nav aria-label="Island navigation mobile" className="pointer-events-auto absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 rounded-2xl border border-white/50 bg-white/40 p-1.5 shadow-glass backdrop-blur-xl md:hidden">
          {worlds.map((w) => {
            const a = islandAccent[w.id]
            return (
              <button
                key={w.id}
                onClick={() => onNavigate(w.id)}
                aria-label={w.name}
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg transition ${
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
function DnaRing({ value, size = 44 }: { value: number; size?: number }) {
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
  const confirmed = preferences.filter((p) => p.status === 'confirmed')
  const savedCount = getSavedProductIds().length
  const eventsCount = getEvents().length
  const topScore = (() => {
    let max = 0
    for (const p of getProducts()) max = Math.max(max, matchProduct(p, confirmed).score)
    return max
  })()
  return (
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
  )
}

import { UniverseScene } from '../components/3d/UniverseScene'
import { TasteBuddyWidget } from '../components/tastebuddy/TasteBuddyWidget'
