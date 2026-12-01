import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { TastePassProvider, useTastePass } from '../store/TastePassContext'
import { AppLayout } from './AppLayout'
import { HomeWorld } from '../worlds/HomeWorld'
import { DNAWorld } from '../worlds/DNAWorld'
import { MarketplaceWorld } from '../worlds/MarketplaceWorld'
import { DiscoveryWorld } from '../worlds/DiscoveryWorld'
import { ObservatoryWorld } from '../worlds/ObservatoryWorld'
import { OnboardingPage } from './OnboardingPage'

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
          <Route
            path="*"
            element={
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
            }
          />
        </Routes>
      </BrowserRouter>
    </TastePassProvider>
  )
}
