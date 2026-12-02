/**
 * Vite-style import.meta.env typing + minimal Node process typings so the
 * shared services compile in both the browser (tsconfig.app) and Node /
 * serverless (tsconfig.backend) contexts.
 */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/**
 * Ambient process: `env` is the only member the shared services touch in the
 * browser; scripts additionally use cwd/exit which exist in real Node.
 */
declare var process: {
  env: Record<string, string | undefined>;
  cwd?: () => string;
  exit?: (code?: number) => never;
};
