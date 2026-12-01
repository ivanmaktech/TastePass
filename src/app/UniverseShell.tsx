import { Suspense } from 'react'
import { Link } from 'react-router-dom'
import { UniverseScene } from '../components/3d/UniverseScene'
import type { WorldId } from '../components/3d/UniverseScene'
import { worlds } from '../components/3d/UniverseScene'
import { GlassButton } from '../components/ui/Glass'

/**
 * 3D shell: renders the universe canvas full-screen and slides functional
 * 2D glass panels over the active island (PRD 4.4 — 3D navigates, HTML works).
 */
export function UniverseShell({
  active,
  onNavigate,
  preferenceCount,
  children,
}: {
  active: WorldId
  onNavigate: (w: WorldId) => void
  preferenceCount: number
  children: React.ReactNode
}) {
  const world = worlds.find((w) => w.id === active)!

  return (
    <div className="relative h-screen w-full overflow-hidden">
      <Suspense fallback={<div className="absolute inset-0 bg-universe" />}>
        <UniverseScene active={active} onNavigate={onNavigate} preferenceCount={preferenceCount} />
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

      {/* "Reset view" hint + link back to classic home */}
      <div className="pointer-events-auto absolute right-4 top-4 z-20 flex gap-2">
        <Link to="/onboarding" className="hidden sm:block">
          <GlassButton variant="ghost" className="!py-1.5 !text-xs">🧬 Quiz</GlassButton>
        </Link>
      </div>

      {/* Functional 2D panel: slides in from the right for non-home worlds */}
      {active !== 'home' && (
        <div className="absolute inset-x-0 bottom-0 top-24 z-10 pointer-events-none sm:inset-y-4 sm:left-auto sm:right-4 sm:bottom-24 sm:top-24 sm:w-[min(92vw,460px)]">
          <div className="pointer-events-auto h-full overflow-y-auto rounded-3xl border border-white/60 bg-white/70 shadow-glass-lg backdrop-blur-2xl sm:p-1">
            {children}
          </div>
        </div>
      )}

      {active === 'home' && (
        <div className="absolute inset-x-0 bottom-24 z-10 flex justify-center px-4">
          <div className="rounded-2xl border border-white/60 bg-white/60 px-5 py-2.5 text-center text-sm text-ink-soft shadow-glass backdrop-blur-xl">
            🤖 Click a portal or island to explore. Drag to orbit, scroll to zoom.
          </div>
        </div>
      )}
    </div>
  )
}
