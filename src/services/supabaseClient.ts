/**
 * TastePass — Supabase client bootstrap.
 * Browser-safe: uses only the publishable/anon key via VITE_ env vars.
 * If env vars are missing, the app falls back to localStorage data services
 * so teammates can develop offline.
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// import.meta.env exists in Vite; fall back to process.env when imported
// from Node (scripts, serverless) so offline/local runs keep working.
const viteEnv =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env ??
  (typeof process !== 'undefined' && typeof process.env !== 'undefined' ? process.env : {});

const supabaseUrl = viteEnv.VITE_SUPABASE_URL;
const supabaseAnonKey = viteEnv.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
