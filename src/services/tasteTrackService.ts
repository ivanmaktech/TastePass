/**
 * TastePass — TasteTrack preference-learning service.
 * Learns Shopping DNA preferences from observed behaviour events (views,
 * saves, feedback, comparisons). Deterministic: only derives preferences
 * from events that actually happened; inferred preferences never overwrite
 * explicit ones (enforced by dnaService.upsertPreferences).
 */
import type { BehaviourEvent, MarketplaceName, PreferenceRecord, PreferenceType, Product } from '../types/tastepass';
import type { QuickFeedbackTag } from './dnaService';
import { getShoppingDNA, processQuickFeedback, upsertPreferences } from './dnaService';
import { localGetEvents } from './localStore';
import { isSupabaseConfigured, supabase } from './supabaseClient';

export interface TasteTrackInsight {
  totalEvents: number;
  viewCount: number;
  saveCount: number;
  feedbackCount: number;
  compareCount: number;
  mostViewedProductId: string | null;
  mostViewedStyle: string | null;
  mostViewedMarketplace: MarketplaceName | null;
  /** Suggestions the engine proposes but has NOT stored — user must confirm. */
  suggestions: TasteTrackSuggestion[];
  learnedCount: number;
}

export interface TasteTrackSuggestion {
  category: PreferenceRecord['category'];
  preference_key: string;
  value: string;
  reason: string;
  confidence: number;
}

const FEEDBACK_TAG_TO_SUGGESTION: Record<
  string,
  { category: PreferenceRecord['category']; preference_key: string }
> = {
  'Too expensive': { category: 'Budget', preference_key: 'budget_max' },
  'Too bulky': { category: 'Functionality', preference_key: 'no_bulky' },
  'Wrong colour': { category: 'Colour', preference_key: 'avoid_colour' },
  'Not my style': { category: 'Style', preference_key: 'avoid_style' },
  'I like this': { category: 'Style', preference_key: 'style' },
  'I prefer something lighter': { category: 'Functionality', preference_key: 'lightweight' },
};

async function fetchEvents(userId: string): Promise<BehaviourEvent[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('behaviour_events')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(500);
    if (!error && data) return data as BehaviourEvent[];
  }
  return localGetEvents(userId).map(
    (e): BehaviourEvent => ({ ...e })
  );
}

function mode<T>(values: T[]): T | null {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: T | null = null;
  let bestCount = 0;
  for (const [v, c] of counts) {
    if (c > bestCount) {
      best = v;
      bestCount = c;
    }
  }
  return bestCount >= 2 ? best : null; // require at least 2 occurrences
}

/**
 * Analyse behaviour events and produce suggestions (not stored).
 * Suggestions become real preferences only after the user confirms —
 * the integrity rule of Shopping DNA.
 */
export function analyseBehaviour(
  events: BehaviourEvent[],
  products: Product[],
  existingPreferences: PreferenceRecord[]
): TasteTrackInsight {
  const productById = new Map(products.map((p) => [p.id, p]));
  const views = events.filter((e) => e.event_type === 'view' && e.product_id);
  const saves = events.filter((e) => e.event_type === 'save');
  const feedbacks = events.filter((e) => e.event_type === 'feedback');
  const compares = events.filter((e) => e.event_type === 'compare');

  const viewCounts = new Map<string, number>();
  for (const e of views) {
    viewCounts.set(e.product_id!, (viewCounts.get(e.product_id!) ?? 0) + 1);
  }
  let mostViewedId: string | null = null;
  let mostViewedCount = 0;
  for (const [pid, c] of viewCounts) {
    if (c > mostViewedCount) {
      mostViewedId = pid;
      mostViewedCount = c;
    }
  }
  const mostViewedProduct = mostViewedId ? productById.get(mostViewedId) ?? null : null;

  const suggestions: TasteTrackSuggestion[] = [];
  const hasExisting = (category: string, key: string, value: string): boolean =>
    existingPreferences.some(
      (p) => p.category === category && p.preference_key === key && p.value === value
    );

  // Suggestion 1: repeated views of the same style (needs ≥2 view events).
  if (mostViewedProduct?.style) {
    if (!hasExisting('Style', 'style', mostViewedProduct.style)) {
      suggestions.push({
        category: 'Style',
        preference_key: 'style',
        value: mostViewedProduct.style,
        reason: `You viewed "${mostViewedProduct.title}" (${mostViewedProduct.style} style) ${mostViewedCount} times`,
        confidence: Math.min(0.6, 0.3 + mostViewedCount * 0.1),
      });
    }
  }

  // Suggestion 2: repeated saves from the same marketplace.
  const savedMarketplaces = saves
    .map((e) => e.marketplace)
    .filter((m): m is MarketplaceName => m !== null);
  const topMarketplace = mode(savedMarketplaces);
  if (topMarketplace && !hasExisting('Shopping Behaviour', 'preferred_marketplace', topMarketplace)) {
    suggestions.push({
      category: 'Shopping Behaviour',
      preference_key: 'preferred_marketplace',
      value: topMarketplace,
      reason: `You saved multiple products from ${topMarketplace}`,
      confidence: 0.55,
    });
  }

  // Suggestion 3: same feedback tag used more than once → stronger signal.
  const tagCounts = new Map<string, number>();
  for (const f of feedbacks) {
    if (f.feedback_tag) tagCounts.set(f.feedback_tag, (tagCounts.get(f.feedback_tag) ?? 0) + 1);
  }
  for (const [tag, count] of tagCounts) {
    const mapping = FEEDBACK_TAG_TO_SUGGESTION[tag];
    if (mapping && count >= 2) {
      const tagFeedback = feedbacks.find((f) => f.feedback_tag === tag)!;
      const p = tagFeedback.product_id ? productById.get(tagFeedback.product_id) : null;
      const value =
        tag === 'Wrong colour' ? p?.colour ?? 'unknown'
        : tag === 'Not my style' ? p?.style ?? 'unknown'
        : tag === 'Too expensive' ? String(Math.max(50, Math.floor((p?.price ?? 150) - 20)))
        : tag === 'I like this' ? p?.style ?? 'liked product'
        : mapping.preference_key === 'no_bulky' ? 'compact' : 'lightweight';
      if (!hasExisting(mapping.category, mapping.preference_key, value)) {
        suggestions.push({
          category: mapping.category,
          preference_key: mapping.preference_key,
          value,
          reason: `You gave "${tag}" feedback ${count} times`,
          confidence: Math.min(0.8, 0.5 + count * 0.1),
        });
      }
    }
  }

  return {
    totalEvents: events.length,
    viewCount: views.length,
    saveCount: saves.length,
    feedbackCount: feedbacks.length,
    compareCount: compares.length,
    mostViewedProductId: mostViewedId,
    mostViewedStyle: mostViewedProduct?.style ?? null,
    mostViewedMarketplace: topMarketplace,
    suggestions,
    learnedCount: existingPreferences.filter((p) => p.preference_type === 'inferred').length,
  };
}

export async function getTasteTrackInsights(
  userId: string,
  products: Product[]
): Promise<TasteTrackInsight> {
  const [events, dna] = await Promise.all([fetchEvents(userId), getShoppingDNA(userId)]);
  return analyseBehaviour(events, products, dna.preferences);
}

export type { QuickFeedbackTag };

/** Apply one confirmed suggestion as a stored inferred preference. */
export async function applySuggestion(
  userId: string,
  suggestion: TasteTrackSuggestion,
  source: string
): Promise<{ error: string | null }> {
  const pref: PreferenceRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    category: suggestion.category,
    preference_key: suggestion.preference_key,
    value: suggestion.value,
    preference_type: 'inferred' as PreferenceType,
    source,
    confidence: suggestion.confidence,
    priority_weight: 0.4,
    reason: suggestion.reason,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  return upsertPreferences(userId, [pref]);
}

/** Re-export so UI can route quick feedback in one import. */
export { processQuickFeedback };
