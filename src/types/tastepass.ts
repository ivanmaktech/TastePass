/**
 * TastePass — canonical shared types.
 * Single source of truth for Web App, Marketplace A/B, TasteBuddy AI and Chrome Extension.
 * Mirrors supabase/migrations/001_init_schema.sql exactly.
 */

// ---------- Database row types ----------

export type PreferenceCategory =
  | 'Style'
  | 'Colour'
  | 'Budget'
  | 'Quality'
  | 'Functionality'
  | 'Shopping Behaviour';

export type PreferenceType = 'explicit' | 'inferred';

export interface UserRow {
  id: string;
  email: string | null;
  display_name: string | null;
  shopping_personality: string | null;
  created_at: string;
}

export interface PreferenceRecord {
  id: string;
  user_id: string;
  category: PreferenceCategory;
  preference_key: string;
  value: string;
  preference_type: PreferenceType;
  source: string;
  confidence: number;
  priority_weight: number;
  reason: string | null;
  created_at: string;
  updated_at: string;
}

export type MarketplaceName = 'Marketplace A' | 'Marketplace B';

export interface Product {
  id: string;
  marketplace: MarketplaceName;
  title: string;
  brand: string;
  price: number;
  currency: string;
  style: string | null;
  colour: string | null;
  size: string | null;
  weight_grams: number | null;
  material: string | null;
  capacity_liters: number | null;
  durability_rating: string | null;
  features: string[];
  intended_usage: string | null;
  image_url: string | null;
  created_at: string;
}

export type BehaviourEventType = 'view' | 'save' | 'feedback' | 'compare';

export interface BehaviourEvent {
  id: string;
  user_id: string;
  product_id: string | null;
  marketplace: MarketplaceName | null;
  event_type: BehaviourEventType;
  feedback_tag: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Recommendation {
  id: string;
  user_id: string;
  product_id: string;
  match_score: number;
  breakdown: Record<string, unknown>;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  created_at: string;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  product_context_id: string | null;
  created_at: string;
}

/** Cosmetic 3D state only — must never replace Shopping DNA. */
export interface WorldState {
  user_id: string;
  current_world: string;
  unlocked_objects: string[];
  updated_at: string;
}

// ---------- Shopping DNA ----------

export interface ShoppingDNA {
  userId: string;
  preferences: PreferenceRecord[];
  explicitPreferences: PreferenceRecord[];
  inferredPreferences: PreferenceRecord[];
  /** Optional fun label from onboarding; never replaces structured preferences. */
  shoppingPersonality: string | null;
  /** 0–100, based on category coverage of actual stored preferences. */
  completeness: number;
}

export interface OnboardingAnswers {
  style?: string;
  colour?: string;
  budgetMin?: number;
  budgetMax?: number;
  qualityPriorities?: string[];
  functionalityPriorities?: string[];
  shoppingBehaviour?: string;
  shoppingPersonality?: string;
}

// ---------- Matching engine ----------

export interface MatchingWeights {
  style: number;
  budget: number;
  colour: number;
  features: number;
  brand: number;
}

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  style: 25,
  budget: 25,
  colour: 20,
  features: 20,
  brand: 10,
};

export type RecommendationBadge = 'Best Match' | 'Best Value' | 'Worth Exploring';

export interface MatchAssessment {
  productId: string;
  score: number; // 0–100, deterministic
  informationCoverage: number; // 0–100, share of applicable weights actually scorable
  matchedReasons: string[];
  mismatches: string[];
  unknownAttributes: string[];
  breakdown: Array<{
    attribute: string;
    weight: number;
    matched: boolean | null; // null = unknown/excluded
    contribution: number | null;
    note?: string;
  }>;
}

export interface ScoredProduct {
  product: Product;
  assessment: MatchAssessment;
  badge?: RecommendationBadge;
}

export interface ProductComparison {
  products: Array<{
    product: Product;
    assessment: MatchAssessment;
  }>;
  summary: string | null;
}

// ---------- TasteBuddy ----------

export type TasteBuddyState =
  | 'idle'
  | 'greeting'
  | 'thinking'
  | 'happy'
  | 'surprised'
  | 'concerned';

export interface ProposedPreference {
  category: PreferenceCategory;
  preference_key: string;
  value: string;
  preference_type: PreferenceType;
  confidence: number;
  reason: string;
}

export interface TasteBuddyResponse {
  reply: string;
  buddyState: TasteBuddyState;
  /** null unless a permanent preference update was detected and awaits user confirmation. */
  proposedPreference: ProposedPreference | null;
}
