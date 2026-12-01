/**
 * TastePass — authentication service.
 * Email sign-up/sign-in plus one-click demo login.
 * When Supabase is not configured (offline dev), falls back to a local
 * demo user stored in localStorage so the app is fully usable.
 */
import { isSupabaseConfigured, supabase } from './supabaseClient';

export interface TastePassUser {
  id: string;
  email: string | null;
  displayName: string;
  isDemo: boolean;
}

const LOCAL_DEMO_KEY = 'tastepass_demo_user';

function getLocalDemoUser(): TastePassUser {
  const raw = localStorage.getItem(LOCAL_DEMO_KEY);
  if (raw) return JSON.parse(raw);
  const demo: TastePassUser = {
    id: crypto.randomUUID(),
    email: null,
    displayName: 'Demo Shopper',
    isDemo: true,
  };
  localStorage.setItem(LOCAL_DEMO_KEY, JSON.stringify(demo));
  return demo;
}

function toTastePassUser(
  user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null
): TastePassUser | null {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email ?? null,
    displayName:
      (user.user_metadata?.display_name as string | undefined) ??
      user.email?.split('@')[0] ??
      'Shopper',
    isDemo: false,
  };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: TastePassUser | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { user: null, error: 'Supabase is not configured. Use demo login for offline mode.' };
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName ?? 'Shopper' } },
  });
  if (error) return { user: null, error: error.message };
  return { user: toTastePassUser(data.user), error: null };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: TastePassUser | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { user: null, error: 'Supabase is not configured. Use demo login for offline mode.' };
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { user: null, error: error.message };
  return { user: toTastePassUser(data.user), error: null };
}

/**
 * One-click demo entry for judges and teammates.
 * Prefers Supabase anonymous sign-in (RLS policies cover auth.uid()); falls
 * back to a persistent local demo user when Supabase is unavailable.
 */
export async function signInAsDemoUser(): Promise<{ user: TastePassUser; error: string | null }> {
  if (isSupabaseConfigured && supabase) {
    // Reuse an existing anonymous session instead of creating a new row every click.
    const existing = await supabase.auth.getSession();
    if (existing.data.session?.user) {
      const u = toTastePassUser(existing.data.session.user);
      if (u) return { user: { ...u, isDemo: true }, error: null };
    }
    const { data, error } = await supabase.auth.signInAnonymously();
    if (!error && data.user) {
      const u = toTastePassUser(data.user);
      if (u) return { user: { ...u, isDemo: true }, error: null };
    }
    // Anonymous sign-ins may be disabled in the Supabase project — fall back locally.
  }
  return { user: getLocalDemoUser(), error: null };
}

export async function getCurrentUser(): Promise<TastePassUser | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) return toTastePassUser(data.user);
  }
  if (localStorage.getItem(LOCAL_DEMO_KEY)) return getLocalDemoUser();
  return null;
}

export async function signOut(): Promise<{ error: string | null }> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) return { error: error.message };
  }
  localStorage.removeItem(LOCAL_DEMO_KEY);
  return { error: null };
}
