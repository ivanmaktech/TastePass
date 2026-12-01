/**
 * Vite-style import.meta.env typing.
 * Kept local so the backend type-checks without requiring vite to be installed.
 */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
