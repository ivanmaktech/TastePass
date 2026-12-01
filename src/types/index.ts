// Core domain types for TastePass.
// These mirror the PRD data model; services are localStorage-backed but
// keep the same shapes a future Supabase backend would return.

export type PreferenceCategory =
  | 'style'
  | 'colour'
  | 'budget'
  | 'quality'
  | 'functionality'
  | 'behaviour'

export type PreferenceSource = 'quiz' | 'user' | 'feedback' | 'conversation'

export interface Preference {
  id: string
  userId: string
  category: PreferenceCategory
  /** Structured key, e.g. "style.minimalist", "budget.max", "functionality.lightweight" */
  key: string
  /** Human readable label, e.g. "Minimalist style" */
  label: string
  /** Normalised value used by the matching engine */
  value: string | number | boolean
  source: PreferenceSource
  /** 0..1 */
  confidence: number
  /** 0..1 importance weight used in matching */
  weight: number
  /** For inferred preferences: why we learned this */
  reason?: string
  status: 'confirmed' | 'pending'
  createdAt: number
  updatedAt: number
}

export type MarketplaceId = 'aurora' | 'nova'

export interface Product {
  id: string
  marketplace: MarketplaceId
  name: string
  brand: string
  price: number
  currency: string
  image: string
  rating?: number
  description: string
  attributes: ProductAttributes
}

export interface ProductAttributes {
  style?: string
  colour?: string
  weightKg?: number
  capacityL?: number
  material?: string
  waterproof?: boolean
  laptopSleeve?: boolean
  warrantyYears?: number
  durability?: 'standard' | 'reinforced' | 'heavy-duty'
  features?: string[]
}

export interface MatchFactor {
  label: string
  status: 'match' | 'mismatch' | 'unknown'
  detail: string
}

export interface MatchResult {
  score: number
  factors: MatchFactor[]
  matches: string[]
  mismatches: string[]
  unknowns: string[]
  /** Fraction of weighted attributes that had product data, 0..1 */
  coverage: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  timestamp: number
  contextProductId?: string
}

export interface BehaviourEvent {
  id: string
  userId: string
  type: 'feedback' | 'view' | 'save' | 'compare' | 'preference_update'
  productId?: string
  marketplace?: MarketplaceId
  label: string
  timestamp: number
}

export interface PendingPreference {
  preference: Preference
  message: string
}

export interface UserProfile {
  id: string
  name: string
  personalityLabel?: string
  onboardedAt?: number
}
