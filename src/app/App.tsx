import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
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
  const { preferences } = useTastePass()
  const [use3D, setUse3D] = useState(false)
  const [modeChecked, setModeChecked] = useState(false)
  const active = WORLD_PATHS[location.pathname] ?? 'home'

  useEffect(() => {
    setUse3D(!prefersReducedMotion() && detectWebGL())
    setModeChecked(true)
  }, [])

  const navigate = useCallback((w: WorldId) => {
    const path = w === 'home' ? '/' : `/${w}`
    window.history.pushState({}, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, [])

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

  const panelContent =
    active === 'dna' ? <DNAWorld /> :
    active === 'marketplace' ? <MarketplaceWorld /> :
    active === 'garden' ? <DiscoveryWorld /> :
    active === 'observatory' ? <ObservatoryWorld /> :
    null

  return (
    <UniverseShell active={active} onNavigate={navigate} preferenceCount={preferences.filter((p) => p.status === 'confirmed').length}>
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.25 }}
        >
          {panelContent}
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
