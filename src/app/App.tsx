import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { TastePassProvider, useTastePass } from '../store/TastePassContext'
import { AppLayout } from './AppLayout'
import { HomeWorld } from '../worlds/HomeWorld'
import { DNAWorld } from '../worlds/DNAWorld'
import { MarketplaceWorld } from '../worlds/MarketplaceWorld'
import { DiscoveryWorld } from '../worlds/DiscoveryWorld'
import { ObservatoryWorld } from '../worlds/ObservatoryWorld'
import { OnboardingPage } from './OnboardingPage'
import { UniverseShell } from './UniverseShell'
import type { LandmarkSelection } from './UniverseShell'
import type { WorldId } from '../components/3d/UniverseScene'

const WORLD_PATHS: Record<string, WorldId> = {
  '/': 'home',
  '/dna': 'dna',
  '/marketplace': 'marketplace',
  '/garden': 'garden',
  '/observatory': 'observatory',
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/** Route-driven 3D universe: path determines the active island. */
function UniverseApp() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  useTastePass()
  const [use3D, setUse3D] = useState(false)
  const [modeChecked, setModeChecked] = useState(false)
  const [landmark, setLandmark] = useState<LandmarkSelection | null>(null)
  const active = WORLD_PATHS[location.pathname] ?? 'home'

  useEffect(() => {
    setUse3D(!prefersReducedMotion() && detectWebGL())
    setModeChecked(true)
  }, [])

  // clear landmark when island changes
  useEffect(() => {
    setLandmark(null)
  }, [active])

  // Always start on the main page (Home Island) when (re-)entering the site,
  // instead of restoring the last feature URL (e.g. /observatory).
  useEffect(() => {
    if (location.pathname !== '/') {
      routerNavigate('/', { replace: true })
    }
    // Run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const navigate = useCallback(
    (w: WorldId) => {
      routerNavigate(w === 'home' ? '/' : `/${w}`)
    },
    [routerNavigate],
  )

  if (!modeChecked) return <div className="min-h-screen bg-universe" />

  if (!use3D) {
    // classic 2D fallback keeps full functionality
    return (
      <AppLayout>
        <Routes>
          <Route path="/" element={<HomeWorld />} />
          <Route path="/dna" element={<DNAWorld />} />
          <Route path="/marketplace" element={<MarketplaceWorld />} />
          <Route path="/garden" element={<DiscoveryWorld />} />
          <Route path="/observatory" element={<ObservatoryWorld />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    )
  }

  return (
    <UniverseShell
      active={active}
      onNavigate={navigate}
      landmark={landmark}
      onLandmark={setLandmark}
      onClosePanel={() => navigate('home')}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={active + (landmark ? `-${landmark.id}` : '')}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.25 }}
        >
          {active === 'dna' && <DNAWorld highlight={landmark?.id ?? null} />}
          {active === 'marketplace' && <MarketplaceWorld highlight={landmark?.id ?? null} />}
          {active === 'garden' && <DiscoveryWorld highlight={landmark?.id ?? null} />}
          {active === 'observatory' && <ObservatoryWorld highlight={landmark?.id ?? null} />}
        </motion.div>
      </AnimatePresence>
    </UniverseShell>
  )
}

function OnboardingGate() {
  const { onboarded } = useTastePass()
  return onboarded ? <Navigate to="/" replace /> : <OnboardingPage />
}

export default function App() {
  return (
    <TastePassProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/onboarding" element={<OnboardingGate />} />
          <Route path="*" element={<UniverseApp />} />
        </Routes>
      </BrowserRouter>
    </TastePassProvider>
  )
}
