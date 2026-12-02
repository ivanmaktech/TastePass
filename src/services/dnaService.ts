/**
 * TastePass — Shopping DNA service.
 * Single source of truth for user preferences across Web App, Marketplaces
 * A/B, TasteBuddy AI and the Chrome Extension.
 *
 * Data integrity rules enforced here:
 *  - Every preference is 'explicit' or 'inferred'.
 *  - An 'inferred' preference NEVER silently overwrites an 'explicit' one.
 *  - Quick feedback produces inferred preferences with confidence < 1 and a reason.
 */
import type {
  OnboardingAnswers,
  PreferenceRecord,
  PreferenceType,
  ShoppingDNA,
} from '../types/tastepass';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { localGetPreferences, localSetPreferences } from './localStore';

export type QuickFeedbackTag =
  | 'Too expensive'
  | 'Too bulky'
  | 'Wrong colour'
  | 'Not my style'
  | 'I like this'
  | 'I prefer something lighter';

const nowIso = () => new Date().toISOString();

function emptyDNA(userId: string): ShoppingDNA {
  return {
    userId,
    preferences: [],
    explicitPreferences: [],
    inferredPreferences: [],
    shoppingPersonality: null,
    completeness: 0,
  };
}

function buildDNA(userId: string, prefs: PreferenceRecord[], personality: string | null): ShoppingDNA {
  const categories = new Set(prefs.map((p) => p.category));
  // Completeness = category coverage across the 6 PRD categories.
  const completeness = Math.round((categories.size / 6) * 100);
  return {
    userId,
    preferences: prefs,
    explicitPreferences: prefs.filter((p) => p.preference_type === 'explicit'),
    inferredPreferences: prefs.filter((p) => p.preference_type === 'inferred'),
    shoppingPersonality: personality,
    completeness,
  };
}

async function fetchProfile(userId: string): Promise<{ shopping_personality: string | null } | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase
    .from('users')
    .select('shopping_personality')
    .eq('id', userId)
    .maybeSingle();
  return data;
}

async function fetchPrefs(userId: string): Promise<PreferenceRecord[]> {
  if (!isSupabaseConfigured || !supabase) return localGetPreferences(userId);
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) return localGetPreferences(userId); // graceful offline fallback
  return (data ?? []) as PreferenceRecord[];
}

/** Read the user's full Shopping DNA profile. */
export async function getShoppingDNA(userId: string): Promise<ShoppingDNA> {
  const [prefs, profile] = await Promise.all([fetchPrefs(userId), fetchProfile(userId)]);
  if (prefs.length === 0 && !profile) return emptyDNA(userId);
  return buildDNA(userId, prefs, profile?.shopping_personality ?? null);
}

/** Persist onboarding quiz answers as explicit preferences. Skipped answers are ignored. */
export async function saveOnboardingAnswers(
  userId: string,
  answers: OnboardingAnswers
): Promise<{ error: string | null }> {
  const toInsert: PreferenceRecord[] = [];
  const base = {
    user_id: userId,
    preference_type: 'explicit' as PreferenceType,
    source: 'onboarding',
    confidence: 1.0,
    priority_weight: 0.5,
    reason: 'Created during onboarding quiz',
  };

  if (answers.style) {
    toInsert.push({ ...base, id: crypto.randomUUID(), category: 'Style', preference_key: 'style', value: answers.style, created_at: nowIso(), updated_at: nowIso() });
  }
  if (answers.colour) {
    toInsert.push({ ...base, id: crypto.randomUUID(), category: 'Colour', preference_key: 'colour', value: answers.colour, created_at: nowIso(), updated_at: nowIso() });
  }
  if (answers.budgetMax !== undefined) {
    toInsert.push({ ...base, id: crypto.randomUUID(), category: 'Budget', preference_key: 'budget_max', value: String(answers.budgetMax), created_at: nowIso(), updated_at: nowIso() });
  }
  if (answers.budgetMin !== undefined) {
    toInsert.push({ ...base, id: crypto.randomUUID(), category: 'Budget', preference_key: 'budget_min', value: String(answers.budgetMin), created_at: nowIso(), updated_at: nowIso() });
  }
  for (const q of answers.qualityPriorities ?? []) {
    toInsert.push({ ...base, id: crypto.randomUUID(), category: 'Quality', preference_key: 'quality_priority', value: q, created_at: nowIso(), updated_at: nowIso() });
  }
  for (const f of answers.functionalityPriorities ?? []) {
    toInsert.push({ ...base, id: crypto.randomUUID(), category: 'Functionality', preference_key: 'functionality_priority', value: f, created_at: nowIso(), updated_at: nowIso() });
  }
  if (answers.shoppingBehaviour) {
    toInsert.push({ ...base, id: crypto.randomUUID(), category: 'Shopping Behaviour', preference_key: 'behaviour', value: answers.shoppingBehaviour, created_at: nowIso(), updated_at: nowIso() });
  }

  return upsertPreferences(userId, toInsert);
}

/**
 * Insert or update preferences. Core integrity rule:
 * an inferred record may NOT overwrite an existing explicit record with the
 * same (user_id, category, preference_key) — the explicit row is preserved.
 */
export async function upsertPreferences(
  userId: string,
  incoming: PreferenceRecord[]
): Promise<{ error: string | null }> {
  const existing = await fetchPrefs(userId);

  const explicitBlocked: PreferenceRecord[] = [];
  const allowed = incoming.filter((inc) => {
    const conflict = existing.find(
      (e) => e.category === inc.category && e.preference_key === inc.preference_key
    );
    if (conflict && conflict.preference_type === 'explicit' && inc.preference_type === 'inferred') {
      explicitBlocked.push(inc);
      return false;
    }
    return true;
  });

  if (explicitBlocked.length > 0) {
    // Non-silent: report which inferred updates were refused.
    console.warn(
      '[dnaService] Refused inferred overwrite of explicit preference(s):',
      explicitBlocked.map((p) => `${p.category}/${p.preference_key}`)
    );
  }

  if (!isSupabaseConfigured || !supabase) {
    const merged = [...existing.filter((e) => !allowed.some((a) => a.category === e.category && a.preference_key === e.preference_key)), ...allowed];
    localSetPreferences(userId, merged);
    return { error: null };
  }

  const { error } = await supabase
    .from('user_preferences')
    .upsert(allowed, { onConflict: 'user_id,category,preference_key' });
  return { error: error ? error.message : null };
}

/** Insert/update a single preference (any type). */
export async function upsertPreference(
  userId: string,
  pref: Omit<PreferenceRecord, 'id' | 'created_at' | 'updated_at' | 'user_id'> & Partial<PreferenceRecord>
): Promise<{ error: string | null }> {
  const full: PreferenceRecord = {
    id: pref.id ?? crypto.randomUUID(),
    user_id: userId,
    category: pref.category,
    preference_key: pref.preference_key,
    value: pref.value,
    preference_type: pref.preference_type,
    source: pref.source ?? 'manual',
    confidence: pref.confidence ?? 1.0,
    priority_weight: pref.priority_weight ?? 0.5,
    reason: pref.reason ?? null,
    created_at: pref.created_at ?? nowIso(),
    updated_at: nowIso(),
  };
  return upsertPreferences(userId, [full]);
}

/** Promote an inferred preference to explicit after user confirmation. */
export async function confirmInferredPreference(userId: string, preferenceId: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    const prefs = localGetPreferences(userId).map((p) =>
      p.id === preferenceId ? { ...p, preference_type: 'explicit' as PreferenceType, confidence: 1.0, source: 'user_confirmed', updated_at: nowIso() } : p
    );
    localSetPreferences(userId, prefs);
    return { error: null };
  }
  const { error } = await supabase
    .from('user_preferences')
    .update({ preference_type: 'explicit', confidence: 1.0, source: 'user_confirmed', updated_at: nowIso() })
    .eq('id', preferenceId)
    .eq('user_id', userId);
  return { error: error ? error.message : null };
}

/** Remove an inferred preference the user rejects. */
export async function rejectInferredPreference(userId: string, preferenceId: string): Promise<{ error: string | null }> {
  return deletePreference(userId, preferenceId);
}

/** Update a preference's priority weight (0–1). */
export async function updatePreferencePriority(
  userId: string,
  preferenceId: string,
  priorityWeight: number
): Promise<{ error: string | null }> {
  const clamped = Math.max(0, Math.min(1, priorityWeight));
  if (!isSupabaseConfigured || !supabase) {
    const prefs = localGetPreferences(userId).map((p) =>
      p.id === preferenceId ? { ...p, priority_weight: clamped, updated_at: nowIso() } : p
    );
    localSetPreferences(userId, prefs);
    return { error: null };
  }
  const { error } = await supabase
    .from('user_preferences')
    .update({ priority_weight: clamped, updated_at: nowIso() })
    .eq('id', preferenceId)
    .eq('user_id', userId);
  return { error: error ? error.message : null };
}

export async function deletePreference(userId: string, preferenceId: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    localSetPreferences(userId, localGetPreferences(userId).filter((p) => p.id !== preferenceId));
    return { error: null };
  }
  const { error } = await supabase
    .from('user_preferences')
    .delete()
    .eq('id', preferenceId)
    .eq('user_id', userId);
  return { error: error ? error.message : null };
}

/** Wipe all preferences for the user (keeps the account). */
export async function resetShoppingDNA(userId: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    localSetPreferences(userId, []);
    return { error: null };
  }
  const { error } = await supabase.from('user_preferences').delete().eq('user_id', userId);
  return { error: error ? error.message : null };
}

/**
 * Convert a quick-feedback tag into a potential inferred preference.
 * Confidence is capped below 1 — only explicit user input is ever 1.0.
 */
function feedbackToPreference(
  tag: QuickFeedbackTag,
  product: { style?: string | null; colour?: string | null; price?: number | null } | null
): { category: PreferenceRecord['category']; preference_key: string; value: string; reason: string; confidence: number } {
  switch (tag) {
    case 'Too expensive':
      return {
        category: 'Budget',
        preference_key: 'budget_max',
        value: String(Math.max(50, Math.floor((product?.price ?? 150) - 20))),
        reason: 'Marked a product as too expensive',
        confidence: 0.6,
      };
    case 'Too bulky':
      return { category: 'Functionality', preference_key: 'no_bulky', value: 'compact', reason: 'Marked a product as too bulky', confidence: 0.6 };
    case 'Wrong colour':
      return { category: 'Colour', preference_key: 'avoid_colour', value: product?.colour ?? 'unknown', reason: 'Marked a product colour as wrong', confidence: 0.6 };
    case 'Not my style':
      return { category: 'Style', preference_key: 'avoid_style', value: product?.style ?? 'unknown', reason: 'Marked a product style as not their own', confidence: 0.6 };
    case 'I like this':
      return { category: 'Shopping Behaviour', preference_key: 'positive_signal', value: product?.style ?? 'liked product', reason: 'Liked a product', confidence: 0.6 };
    case 'I prefer something lighter':
      return { category: 'Functionality', preference_key: 'lightweight', value: 'lightweight', reason: 'Asked for something lighter', confidence: 0.7 };
  }
}

/**
 * Process quick feedback: stores an inferred preference (never overwriting an
 * explicit one — enforced inside upsertPreferences) and returns whether a
 * user confirmation is recommended because an explicit conflict exists.
 */
export async function processQuickFeedback(
  userId: string,
  tag: QuickFeedbackTag,
  product?: { id: string; marketplace: string; style?: string | null; colour?: string | null; price?: number | null }
): Promise<{ error: string | null; needsConfirmation: boolean; preference: PreferenceRecord | null }> {
  const derived = feedbackToPreference(tag, product ?? null);
  const existing = await fetchPrefs(userId);

  const conflict = existing.find(
    (e) => e.category === derived.category && e.preference_key === derived.preference_key
  );
  const needsConfirmation =
    Boolean(conflict) && conflict!.preference_type === 'explicit' && conflict!.value !== derived.value;

  const pref: PreferenceRecord = {
    id: crypto.randomUUID(),
    user_id: userId,
    category: derived.category,
    preference_key: derived.preference_key,
    value: derived.value,
    preference_type: 'inferred',
    source: `quick_feedback:${tag}`,
    confidence: derived.confidence,
    priority_weight: 0.4,
    reason: derived.reason,
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  const { error } = await upsertPreferences(userId, [pref]);
  return { error, needsConfirmation, preference: pref };
}
