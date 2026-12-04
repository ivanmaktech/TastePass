import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Preference, Product, UserProfile } from '../types'
import * as store from '../services/store'

interface TastePassState {
  profile: UserProfile
  preferences: Preference[]
  savedIds: string[]
  /** Product the user currently has open in a detail modal (any island) — read by TasteBuddy. */
  viewedProduct: Product | null
  setViewedProduct: (p: Product | null) => void
  onboarded: boolean
  refresh: () => void
  completeOnboarding: (label: string) => void
  addPreference: (pref: Preference) => void
  updatePreference: (pref: Preference) => void
  removePreference: (id: string) => void
  confirmPreference: (id: string) => void
  resetDNA: () => void
  toggleSaved: (product: Product) => boolean
}

const Ctx = createContext<TastePassState | null>(null)

export function TastePassProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(store.getProfile())
  const [preferences, setPreferences] = useState<Preference[]>(store.getPreferences())
  const [savedIds, setSavedIds] = useState<string[]>(store.getSavedProductIds())
  const [viewedProduct, setViewedProduct] = useState<Product | null>(null)

  const refresh = useCallback(() => {
    setProfile(store.getProfile())
    setPreferences(store.getPreferences())
    setSavedIds(store.getSavedProductIds())
  }, [])

  useEffect(() => {
    // Backend session: one-click demo login, then hydrate DNA + products so
    // real data replaces the local cache. refresh() picks up whatever loaded.
    let cancelled = false
    void (async () => {
      await store.initSession()
      await store.refreshProductsFromBackend()
      if (!cancelled) refresh()
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // cross-tab sync keeps marketplace A/B consistent
    const handler = () => refresh()
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [refresh])

  const value = useMemo<TastePassState>(
    () => ({
      profile,
      preferences,
      savedIds,
      viewedProduct,
      setViewedProduct,
      onboarded: profile.onboardedAt != null,
      refresh,
      completeOnboarding: (label) => {
        const next = { ...store.getProfile(), onboardedAt: Date.now(), personalityLabel: label }
        store.saveProfile(next)
        refresh()
      },
      addPreference: (pref) => {
        store.savePreference(pref)
        refresh()
      },
      updatePreference: (pref) => {
        store.savePreference(pref)
        refresh()
      },
      removePreference: (id) => {
        store.deletePreference(id)
        refresh()
      },
      confirmPreference: (id) => {
        const pref = store.getPreferences().find((p) => p.id === id)
        if (pref) {
          pref.status = 'confirmed'
          pref.confidence = 1
          store.confirmPendingPreference(id)
          store.logEvent({ type: 'preference_update', label: `Confirmed: ${pref.label}` })
          refresh()
        }
      },
      resetDNA: () => {
        store.resetDNA()
        refresh()
      },
      toggleSaved: (product) => {
        const added = store.toggleSaved(product.id)
        store.logEvent({
          type: 'save',
          productId: product.id,
          marketplace: product.marketplace,
          label: `${added ? 'Saved' : 'Unsaved'} ${product.name}`,
        })
        refresh()
        return added
      },
    }),
    [profile, preferences, savedIds, viewedProduct, refresh],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTastePass(): TastePassState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useTastePass must be used within TastePassProvider')
  return ctx
}
