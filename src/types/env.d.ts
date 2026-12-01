/**
 * Vite-style import.meta.env typing.
 * Kept local so the backend type-checks without requiring vite to be installed.
 * At runtime, supabaseClient.ts falls back to process.env when import.meta.env
 * is absent (Node/scripts/serverless).
 */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
