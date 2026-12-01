import type {
  BehaviourEvent,
  ChatMessage,
  MarketplaceId,
  Preference,
  PreferenceCategory,
  Product,
  UserProfile,
} from '../types'
import { seedProducts } from '../data/seedProducts'

// localStorage-backed persistence layer. Swap these implementations for
// Supabase calls later without changing consumers.

const KEYS = {
  profile: 'tastepass.profile',
  preferences: 'tastepass.preferences',
  messages: 'tastepass.messages',
  events: 'tastepass.events',
  saved: 'tastepass.saved',
  worldState: 'tastepass.worldState',
}

export const USER_ID = 'local-user'

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
}

// ---- Profile ----

export function getProfile(): UserProfile {
  return read<UserProfile>(KEYS.profile) ?? { id: USER_ID, name: 'Explorer' }
}

export function saveProfile(profile: UserProfile) {
  write(KEYS.profile, profile)
}

export function isOnboarded(): boolean {
  return getProfile().onboardedAt != null
}

// ---- Preferences (Shopping DNA) ----

export function getPreferences(): Preference[] {
  return read<Preference[]>(KEYS.preferences) ?? []
}

export function savePreference(pref: Preference) {
  const all = getPreferences()
  const existing = all.find((p) => p.id === pref.id)
  if (existing) {
    // Explicit preferences are edited, never silently replaced by inferred ones.
    if (existing.source !== 'feedback' && pref.source === 'feedback') return
    Object.assign(existing, pref, { updatedAt: Date.now() })
  } else {
    all.push(pref)
  }
  write(KEYS.preferences, all)
}

export function deletePreference(id: string) {
  write(KEYS.preferences, getPreferences().filter((p) => p.id !== id))
}

export function resetDNA() {
  write(KEYS.preferences, [])
  write(KEYS.events, [])
  write(KEYS.messages, [])
  write(KEYS.saved, [])
  saveProfile({ id: USER_ID, name: 'Explorer' })
}

export function newPreference(
  partial: Omit<Preference, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'status'> &
    Partial<Pick<Preference, 'status'>>,
): Preference {
  const now = Date.now()
  return {
    id: `pref-${now}-${Math.random().toString(36).slice(2, 7)}`,
    userId: USER_ID,
    status: partial.status ?? 'confirmed',
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
}

// ---- Products ----

export function getProducts(marketplace?: MarketplaceId): Product[] {
  return marketplace ? seedProducts.filter((p) => p.marketplace === marketplace) : seedProducts
}

export function getProduct(id: string): Product | undefined {
  return seedProducts.find((p) => p.id === id)
}

// ---- Saved products ----

export function getSavedProductIds(): string[] {
  return read<string[]>(KEYS.saved) ?? []
}

export function toggleSaved(productId: string): boolean {
  const saved = getSavedProductIds()
  const idx = saved.indexOf(productId)
  if (idx >= 0) saved.splice(idx, 1)
  else saved.push(productId)
  write(KEYS.saved, saved)
  return idx < 0
}

// ---- Behaviour events ----

export function getEvents(): BehaviourEvent[] {
  return read<BehaviourEvent[]>(KEYS.events) ?? []
}

export function logEvent(
  event: Omit<BehaviourEvent, 'id' | 'userId' | 'timestamp'> & Partial<BehaviourEvent>,
) {
  const all = getEvents()
  all.push({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: USER_ID,
    timestamp: Date.now(),
    ...event,
  })
  write(KEYS.events, all)
}

// ---- Chat ----

export function getMessages(): ChatMessage[] {
  return read<ChatMessage[]>(KEYS.messages) ?? []
}

export function appendMessage(message: ChatMessage) {
  const all = getMessages()
  all.push(message)
  write(KEYS.messages, all)
}

export function clearMessages() {
  write(KEYS.messages, [])
}

// ---- World state (cosmetic only, per PRD never replaces DNA) ----

export function getWorldState(): Record<string, unknown> {
  return read<Record<string, unknown>>(KEYS.worldState) ?? {}
}

export function setWorldState(state: Record<string, unknown>) {
  write(KEYS.worldState, state)
}

// ---- Helpers ----

export function getPreferencesByCategory(category: PreferenceCategory): Preference[] {
  return getPreferences().filter((p) => p.category === category)
}

export function getKeyValuePreference(key: string): Preference | undefined {
  return getPreferences().find((p) => p.key === key && p.status === 'confirmed')
}
