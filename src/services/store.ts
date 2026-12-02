import type {
  BehaviourEvent,
  ChatMessage,
  MarketplaceId,
  Preference,
  PreferenceCategory,
  Product,
  UserProfile,
} from '../types'
import type { PreferenceRecord, MarketplaceName } from '../types/tastepass'
import { signInAsDemoUser, getCurrentUser, signOut } from './authService'
import {
  getShoppingDNA,
  upsertPreferences,
  deletePreference as backendDeletePreference,
  confirmInferredPreference,
  resetShoppingDNA,
} from './dnaService'
import { getProductsByMarketplace, logBehaviourEvent } from './marketplaceService'
import { getWorldState, updateWorldState } from './worldStateService'
import { seedProducts } from '../data/seedProducts'

// Persistence layer: the original localStorage cache remains the synchronous
// source for rendering, and every mutation now ALSO writes through to the
// TastePass backend (Supabase via dnaService/authService, or the offline
// localStorage fallback those services provide). This keeps all existing UI
// unchanged while giving real persistence across sessions and marketplaces.

const KEYS = {
  profile: 'tastepass.profile',
  preferences: 'tastepass.preferences',
  messages: 'tastepass.messages',
  events: 'tastepass.events',
  saved: 'tastepass.saved',
  worldState: 'tastepass.worldState',
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

/** Stable fallback id used before a backend session exists (offline mode). */
export const USER_ID = 'local-user'

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
}

// ---- Backend session (demo login, shared with extension + serverless APIs) ----

let backendUser: { id: string } | null = null
let hydrated = false

/** One-click demo login + hydrate profile/DNA/world state from the backend. */
export async function initSession(): Promise<{ userId: string; name: string } | null> {
  const { user } = await signInAsDemoUser()
  if (!user) return null
  backendUser = { id: user.id }
  const profile: UserProfile = {
    id: user.id,
    name: user.isDemo ? 'Demo Shopper' : user.displayName,
  }
  write(KEYS.profile, profile)

  // Hydrate DNA from backend (Supabase or its own offline fallback).
  try {
    const dna = await getShoppingDNA(user.id)
    if (dna.preferences.length > 0) {
      write(KEYS.preferences, dna.preferences.map(toFrontendPreference))
    }
  } catch {
    /* offline — cached localStorage data remains authoritative */
  }

  // Hydrate cosmetic world state (never replaces DNA).
  try {
    const ws = await getWorldState(user.id)
    if (ws && ws.unlocked_objects) {
      write(KEYS.worldState, { currentWorld: ws.current_world, unlocked: ws.unlocked_objects })
    }
  } catch {
    /* offline */
  }

  hydrated = true
  return { userId: user.id, name: profile.name }
}

export function isSessionReady(): boolean {
  return hydrated
}

export async function endSession(): Promise<void> {
  await signOut()
  backendUser = null
}

// ---- Shape conversion: shared backend records <-> frontend domain types ----

const CATEGORY_MAP: Record<PreferenceRecord['category'], PreferenceCategory> = {
  Style: 'style',
  Colour: 'colour',
  Budget: 'budget',
  Quality: 'quality',
  Functionality: 'functionality',
  'Shopping Behaviour': 'behaviour',
}

const SOURCE_MAP: Record<string, Preference['source']> = {
  onboarding: 'quiz',
  quiz: 'quiz',
  manual: 'user',
  user_confirmed: 'user',
  conversation: 'conversation',
}

function toFrontendPreference(rec: PreferenceRecord): Preference {
  return {
    id: rec.id,
    userId: rec.user_id,
    category: CATEGORY_MAP[rec.category] ?? 'behaviour',
    key: frontendKey(rec),
    label: rec.preference_key.replace(/[._]/g, ' '),
    value: coerceValue(rec.value),
    source: SOURCE_MAP[rec.source] ?? (rec.preference_type === 'inferred' ? 'feedback' : 'user'),
    confidence: rec.confidence,
    weight: rec.priority_weight,
    reason: rec.reason ?? undefined,
    status: rec.preference_type === 'inferred' && rec.confidence < 1 ? 'pending' : 'confirmed',
    createdAt: new Date(rec.created_at).getTime(),
    updatedAt: new Date(rec.updated_at).getTime(),
  }
}

function frontendKey(rec: PreferenceRecord): string {
  const cat = CATEGORY_MAP[rec.category] ?? 'behaviour'
  // Normalise known backend keys onto the frontend's structured keys.
  const k = rec.preference_key
  if (k === 'style') return `${cat}.style`
  if (k === 'colour' || k === 'avoid_colour') return `${cat}.colour`
  if (k === 'budget_max') return 'budget.max'
  if (k === 'budget_min' || k === 'budget_ideal') return 'budget.ideal'
  if (k === 'lightweight') return 'functionality.lightweight'
  if (k === 'no_bulky' || k === 'not_bulky') return 'functionality.lightweight'
  if (k === 'waterproof') return 'functionality.waterproof'
  if (k === 'laptopSleeve' || k === 'laptop sleeve') return 'functionality.laptopSleeve'
  if (k === 'spacious') return 'functionality.spacious'
  if (k === 'quality_priority' || k === 'durability') return 'quality.durability'
  if (k === 'functionality_priority') return `functionality.${rec.value}`
  return `${cat}.${k}`
}

function coerceValue(raw: string): string | number | boolean {
  if (raw === 'true') return true
  if (raw === 'false') return false
  if (raw !== '' && !isNaN(Number(raw))) return Number(raw)
  return raw
}

function toBackendRecord(pref: Preference): PreferenceRecord {
  const category =
    (Object.entries(CATEGORY_MAP).find(([, front]) => front === pref.category)?.[0] ??
      'Shopping Behaviour') as PreferenceRecord['category']
  const explicit = pref.source === 'quiz' || pref.source === 'user'
  return {
    id: pref.id,
    user_id: pref.userId,
    category,
    preference_key: pref.key.split('.').slice(1).join('.') || pref.key,
    value: String(pref.value),
    preference_type: pref.status === 'confirmed' && explicit ? 'explicit' : 'inferred',
    source: pref.source === 'feedback' ? `quick_feedback:${pref.label}` : pref.source,
    confidence: pref.confidence,
    priority_weight: pref.weight,
    reason: pref.reason ?? null,
    created_at: new Date(pref.createdAt).toISOString(),
    updated_at: new Date(pref.updatedAt).toISOString(),
  }
}

const MARKETPLACE_MAP: Record<MarketplaceId, MarketplaceName> = {
  aurora: 'Marketplace A',
  nova: 'Marketplace B',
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
  // Write-through to backend; dnaService enforces the explicit-overwrite rule
  // server-side too (inferred records never replace explicit ones silently).
  const userId = backendUser?.id ?? pref.userId
  void upsertPreferences(userId, [toBackendRecord({ ...pref, userId })]).catch(() => {})
}

export function deletePreference(id: string) {
  write(KEYS.preferences, getPreferences().filter((p) => p.id !== id))
  if (backendUser) void backendDeletePreference(backendUser.id, id).catch(() => {})
}

export function confirmPendingPreference(id: string) {
  const pref = getPreferences().find((p) => p.id === id)
  if (!pref) return
  pref.status = 'confirmed'
  pref.confidence = 1
  pref.updatedAt = Date.now()
  write(KEYS.preferences, getPreferences().map((p) => (p.id === id ? pref : p)))
  if (backendUser) void confirmInferredPreference(backendUser.id, id).catch(() => {})
}

export function resetDNA() {
  write(KEYS.preferences, [])
  write(KEYS.events, [])
  write(KEYS.messages, [])
  write(KEYS.saved, [])
  saveProfile({ id: USER_ID, name: 'Explorer' })
  if (backendUser) void resetShoppingDNA(backendUser.id).catch(() => {})
}

export function newPreference(
  partial: Omit<Preference, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'status'> &
    Partial<Pick<Preference, 'status'>>,
): Preference {
  const now = Date.now()
  return {
    id: `pref-${now}-${Math.random().toString(36).slice(2, 7)}`,
    userId: getProfile().id,
    status: partial.status ?? 'confirmed',
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
}

// ---- Products ----
// The seed catalogue remains the synchronous demo data; when Supabase is
// configured, products are refreshed from the shared products table in the
// background (and converted into the frontend shape). NULL attributes stay
// undefined so the matching engine treats them as honest unknowns.

let remoteProductsLoaded = false

function toFrontendProduct(p: {
  id: string
  marketplace: string
  title: string
  brand: string
  price: number
  currency: string
  style: string | null
  colour: string | null
  weight_grams: number | null
  capacity_liters: number | null
  material: string | null
  durability_rating: string | null
  features: string[]
  intended_usage: string | null
}): Product | null {
  const marketplace = p.marketplace === 'Marketplace A' ? 'aurora' : p.marketplace === 'Marketplace B' ? 'nova' : null
  if (!marketplace) return null
  return {
    id: p.id,
    marketplace: marketplace as MarketplaceId,
    name: p.title,
    brand: p.brand,
    price: Number(p.price),
    currency: p.currency,
    image: '🎒',
    description: p.intended_usage ?? p.title,
    attributes: {
      style: p.style ?? undefined,
      colour: p.colour ?? undefined,
      weightKg: p.weight_grams != null ? p.weight_grams / 1000 : undefined,
      capacityL: p.capacity_liters != null ? Number(p.capacity_liters) : undefined,
      material: p.material ?? undefined,
      durability:
        p.durability_rating === 'High' ? 'heavy-duty' : p.durability_rating === 'Medium' ? 'reinforced' : p.durability_rating === 'Low' ? 'standard' : undefined,
      features: Array.isArray(p.features) ? p.features : [],
    },
  }
}

/** Refresh the catalogue from the backend (no-op offline). Call at startup. */
export async function refreshProductsFromBackend(): Promise<void> {
  if (remoteProductsLoaded) return
  remoteProductsLoaded = true
  try {
    const [a, b] = await Promise.all([
      getProductsByMarketplace('Marketplace A'),
      getProductsByMarketplace('Marketplace B'),
    ])
    const converted = [...a, ...b]
      .map((p) => toFrontendProduct(p as never))
      .filter((p): p is Product => p !== null)
    if (converted.length > 0) {
      // Replace the in-memory catalogue with the shared backend catalogue.
      remoteProducts = converted
    }
  } catch {
    /* offline — seed catalogue remains */
  }
}

let remoteProducts: Product[] | null = null

export function getProducts(marketplace?: MarketplaceId): Product[] {
  const source = remoteProducts ?? seedProducts
  return marketplace ? source.filter((p) => p.marketplace === marketplace) : source
}

export function getProduct(id: string): Product | undefined {
  return getProducts().find((p) => p.id === id)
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
  const full: BehaviourEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: getProfile().id,
    timestamp: Date.now(),
    ...event,
  }
  all.push(full)
  write(KEYS.events, all)
  // Write-through to the behaviour_events table for real insights.
  const userId = backendUser?.id ?? full.userId
  void logBehaviourEvent(userId, {
    product_id: event.productId ?? null,
    marketplace: event.marketplace ? MARKETPLACE_MAP[event.marketplace] : null,
    event_type: event.type === 'preference_update' ? 'feedback' : event.type,
    feedback_tag: event.type === 'feedback' ? event.label : null,
    metadata: { label: event.label },
  }).catch(() => {})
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

export function getWorldStateLocal(): Record<string, unknown> {
  return read<Record<string, unknown>>(KEYS.worldState) ?? {}
}

export function setWorldStateLocal(state: Record<string, unknown>) {
  write(KEYS.worldState, state)
  const userId = backendUser?.id
  if (userId && typeof state.currentWorld === 'string') {
    void updateWorldState(userId, {
      current_world: state.currentWorld,
      unlocked_objects: Array.isArray(state.unlocked) ? (state.unlocked as string[]) : undefined,
    }).catch(() => {})
  }
}

// Keep the original export names used by any consumer.
export { getWorldStateLocal as getWorldState, setWorldStateLocal as setWorldState }

// ---- Helpers ----

export function getPreferencesByCategory(category: PreferenceCategory): Preference[] {
  return getPreferences().filter((p) => p.category === category)
}

export function getKeyValuePreference(key: string): Preference | undefined {
  return getPreferences().find((p) => p.key === key && p.status === 'confirmed')
}

export { getCurrentUser }
