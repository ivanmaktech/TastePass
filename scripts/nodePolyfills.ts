/**
 * Node.js polyfills for running TastePass services outside the browser
 * (scripts/testBackend.ts). Installs a minimal in-memory localStorage,
 * a crypto.randomUUID alias, and import.meta.env fallbacks.
 *
 * Must be imported BEFORE any service module.
 */
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

export function installNodePolyfills(): void {
  const g = globalThis as Record<string, unknown>;

  // ---------- minimal localStorage ----------
  if (typeof g.localStorage === 'undefined') {
    class MemoryStorage {
      private store = new Map<string, string>();
      getItem(key: string): string | null {
        return this.store.has(key) ? (this.store.get(key) as string) : null;
      }
      setItem(key: string, value: string): void {
        this.store.set(key, String(value));
      }
      removeItem(key: string): void {
        this.store.delete(key);
      }
      clear(): void {
        this.store.clear();
      }
      key(index: number): string | null {
        return [...this.store.keys()][index] ?? null;
      }
      get length(): number {
        return this.store.size;
      }
    }
    g.localStorage = new MemoryStorage();
  }

  // ---------- crypto.randomUUID ----------
  const cryptoObj = (g.crypto ?? {}) as Record<string, unknown>;
  if (typeof cryptoObj.randomUUID !== 'function') {
    cryptoObj.randomUUID = (): string => {
      // RFC4122 v4 via random bytes
      const b = new Uint8Array(16);
      for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    };
    g.crypto = cryptoObj;
  }

  // ---------- import.meta.env shim (tsx runs ESM but doesn't define env) ----------
  const meta = (import.meta as unknown as Record<string, unknown>);
  if (!meta.env) {
    meta.env = { ...process.env };
  }

  // ---------- load .env into process.env if present ----------
  try {
    const envFile = path.join(process.cwd?.() ?? ".", ".env");
    if (fs.existsSync(envFile) && !process.env.VITE_SUPABASE_URL) {
      for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
        if (m && !line.trim().startsWith('#')) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  } catch {
    // ignore — offline test still works without env
  }

  // Silence chatty service-layer offline warnings during tests
  const origWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    const first = String(args[0] ?? '');
    if (first.includes('[dnaService]')) return; // expected during overwrite-protection test
    origWarn(...args);
  };
  void os; // os imported for future use (keeps tsconfig happy if unused later)
}
