/**
 * TastePass — world state service.
 * Cosmetic 3D persistence ONLY (current world, unlocked decorative objects).
 * Must never be used as a substitute for Shopping DNA preferences.
 */
import type { WorldState } from '../types/tastepass';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_KEY = 'tastepass_local_world_state';

export async function getWorldState(userId: string): Promise<WorldState> {
  if (!isSupabaseConfigured || !supabase) {
    const raw = localStorage.getItem(`${LOCAL_KEY}:${userId}`);
    if (raw) return JSON.parse(raw) as WorldState;
    return { user_id: userId, current_world: 'Home Island', unlocked_objects: [], updated_at: new Date().toISOString() };
  }
  const { data, error } = await supabase
    .from('world_state')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) {
    return { user_id: userId, current_world: 'Home Island', unlocked_objects: [], updated_at: new Date().toISOString() };
  }
  return data as WorldState;
}

export async function updateWorldState(
  userId: string,
  patch: { current_world?: string; unlocked_objects?: string[] }
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    const current = await getWorldState(userId);
    const next: WorldState = {
      ...current,
      ...patch,
      user_id: userId,
      updated_at: new Date().toISOString(),
    };
    localStorage.setItem(`${LOCAL_KEY}:${userId}`, JSON.stringify(next));
    return { error: null };
  }
  const { error } = await supabase
    .from('world_state')
    .upsert(
      { user_id: userId, ...patch, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );
  return { error: error ? error.message : null };
}
