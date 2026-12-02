/**
 * TastePass — marketplace service.
 * Product catalogue queries, behaviour logging and real-data insights.
 * Works identically for Marketplace A and Marketplace B: both read the same
 * products table and the same Shopping DNA, so preference updates are
 * reflected across both environments.
 */
import type {
  BehaviourEventType,
  MarketplaceName,
  PreferenceRecord,
  Product,
} from '../types/tastepass';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import {
  localAppendEvent,
  localGetEvents,
  localGetProductById,
  localGetProductsByMarketplace,
  localSaveProduct,
} from './localStore';

export async function getProductsByMarketplace(marketplace: MarketplaceName): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) return localGetProductsByMarketplace(marketplace);
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('marketplace', marketplace)
    .order('price', { ascending: true });
  if (error || !data || data.length === 0) {
    // Graceful fallback keeps teammates unblocked offline.
    return localGetProductsByMarketplace(marketplace);
  }
  return data as Product[];
}

export async function getProductById(id: string): Promise<Product | null> {
  if (!isSupabaseConfigured || !supabase) return localGetProductById(id);
  const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle();
  if (error || !data) return localGetProductById(id);
  return data as Product;
}

export async function saveProduct(product: Product): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    localSaveProduct(product);
    return { error: null };
  }
  const { error } = await supabase.from('products').upsert(product, { onConflict: 'id' });
  return { error: error ? error.message : null };
}

export async function logBehaviourEvent(
  userId: string,
  event: {
    product_id?: string | null;
    marketplace?: MarketplaceName | null;
    event_type: BehaviourEventType;
    feedback_tag?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<{ error: string | null }> {
  const row = {
    id: crypto.randomUUID(),
    user_id: userId,
    product_id: event.product_id ?? null,
    marketplace: event.marketplace ?? null,
    event_type: event.event_type,
    feedback_tag: event.feedback_tag ?? null,
    metadata: event.metadata ?? {},
    created_at: new Date().toISOString(),
  };
  if (!isSupabaseConfigured || !supabase) {
    localAppendEvent(row);
    return { error: null };
  }
  const { error } = await supabase.from('behaviour_events').insert(row);
  return { error: error ? error.message : null };
}

export interface UserInsights {
  totalEvents: number;
  savedProducts: number;
  feedbackCount: number;
  feedbackByTag: Record<string, number>;
  topProductCategories: string[];
  averageFeedbackPrice: number | null;
  recentEventCount: number;
}

/**
 * Derive insights ONLY from stored user data. No fabricated analytics:
 * counts are computed from behaviour_events and preference rows.
 */
export async function getUserInsights(userId: string): Promise<UserInsights> {
  let events: Array<{ event_type: string; feedback_tag: string | null; metadata: Record<string, unknown>; created_at: string; product_id: string | null }> = [];

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('behaviour_events')
      .select('event_type, feedback_tag, metadata, created_at, product_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error && data) events = data;
  } else {
    events = localGetEvents(userId);
  }

  const feedbackByTag: Record<string, number> = {};
  for (const e of events) {
    if (e.event_type === 'feedback' && e.feedback_tag) {
      feedbackByTag[e.feedback_tag] = (feedbackByTag[e.feedback_tag] ?? 0) + 1;
    }
  }

  // Saved products = distinct saved product ids from events.
  const savedIds = new Set(
    events.filter((e) => e.event_type === 'save').map((e) => e.product_id).filter(Boolean) as string[]
  );

  // Average price of feedback'd products, if we can resolve them.
  const feedbackPrices: number[] = [];
  if (isSupabaseConfigured && supabase) {
    const feedbackProductIds = [...new Set(events.filter((e) => e.event_type === 'feedback').map((e) => e.product_id).filter(Boolean) as string[])];
    for (const pid of feedbackProductIds) {
      const { data } = await supabase.from('products').select('price').eq('id', pid).maybeSingle();
      if (data?.price != null) feedbackPrices.push(Number(data.price));
    }
  } else {
    for (const pid of new Set(events.filter((e) => e.event_type === 'feedback').map((e) => e.product_id).filter(Boolean) as string[])) {
      const p = localGetProductById(pid);
      if (p) feedbackPrices.push(p.price);
    }
  }

  return {
    totalEvents: events.length,
    savedProducts: savedIds.size,
    feedbackCount: events.filter((e) => e.event_type === 'feedback').length,
    feedbackByTag,
    topProductCategories: [], // populated by callers from Shopping DNA preference categories (real data)
    averageFeedbackPrice:
      feedbackPrices.length > 0
        ? Math.round((feedbackPrices.reduce((a, b) => a + b, 0) / feedbackPrices.length) * 100) / 100
        : null,
    recentEventCount: events.filter(
      (e) => Date.now() - new Date(e.created_at).getTime() < 7 * 24 * 60 * 60 * 1000
    ).length,
  };
}

/** Category counts from the actual Shopping DNA — used by Insight Observatory. */
export function deriveTopCategories(preferences: PreferenceRecord[]): Array<{ category: string; count: number }> {
  const counts: Record<string, number> = {};
  for (const p of preferences) counts[p.category] = (counts[p.category] ?? 0) + 1;
  return Object.entries(counts)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}
