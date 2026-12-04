/**
 * TastePass — Chrome Extension bridge (Vercel /api/extension-sync).
 *
 * Manifest V3 side panel endpoints:
 *  GET  ?userId=...            → the user's Shopping DNA
 *  POST { action: 'assess' }   → deterministic match score for extracted
 *                                storefront product attributes (evaluateProduct)
 *  POST { action: 'feedback' } → sync quick feedback into the user's Shopping DNA
 *
 * CORS-enabled for extension use. Keys stay server-side.
 */
import type {
  MarketplaceName,
  PreferenceRecord,
  Product,
  ShoppingDNA,
} from '../src/types/tastepass';
import { evaluateProduct } from '../src/services/matchingEngine';
import { processQuickFeedback } from '../src/services/dnaService';
import type { QuickFeedbackTag } from '../src/services/dnaService';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// ---------------------------------------------------------------- Supabase
// Server-side client built per-request using env vars. Supabase JS is a plain
// HTTPS client, so it works inside a Vercel Node function without a browser.
import { createClient } from '@supabase/supabase-js';

function getServerSupabase() {
  const url = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function fetchDNA(userId: string): Promise<ShoppingDNA> {
  const sb = getServerSupabase();
  if (!sb) return { userId, preferences: [], explicitPreferences: [], inferredPreferences: [], shoppingPersonality: null, completeness: 0 };
  const { data, error } = await sb
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  const prefs = (error ? [] : (data ?? [])) as PreferenceRecord[];
  const categories = new Set(prefs.map((p) => p.category));
  return {
    userId,
    preferences: prefs,
    explicitPreferences: prefs.filter((p) => p.preference_type === 'explicit'),
    inferredPreferences: prefs.filter((p) => p.preference_type === 'inferred'),
    shoppingPersonality: null,
    completeness: Math.round((categories.size / 6) * 100),
  };
}

/** Normalise partial extracted product attributes into a Product for scoring. */
function normaliseExtractedProduct(raw: Record<string, unknown>, marketplace: MarketplaceName): Product {
  return {
    id: (raw.id as string) ?? crypto.randomUUID(),
    marketplace,
    title: (raw.title as string) ?? 'Unknown product',
    brand: (raw.brand as string) ?? 'Unknown brand',
    price: raw.price != null ? Number(raw.price) : null as unknown as number,
    currency: (raw.currency as string) ?? 'MYR',
    style: (raw.style as string) ?? null,
    colour: (raw.colour as string) ?? raw.colour_name as string | null ?? null,
    size: (raw.size as string) ?? null,
    weight_grams: raw.weight_grams != null ? Number(raw.weight_grams) : null,
    material: (raw.material as string) ?? null,
    capacity_liters: raw.capacity_liters != null ? Number(raw.capacity_liters) : null,
    durability_rating: (raw.durability_rating as string) ?? null,
    features: Array.isArray(raw.features) ? (raw.features as string[]) : [],
    intended_usage: (raw.intended_usage as string) ?? null,
    image_url: (raw.image_url as string) ?? null,
    created_at: '',
  };
}

// Vercel standard Node.js handler signature: (req, res) => void.
// (The previous Web-Fetch style returned `Response` objects, which Vercel's
// Node runtime ignores — causing 60s timeouts. All responses go through res.)
type VercelReq = {
  method?: string
  url?: string
  body?: unknown
  query?: Record<string, string | string[] | undefined>
}

type VercelRes = {
  setHeader: (name: string, value: string) => void
  status: (code: number) => { json: (payload: unknown) => void; end: () => void }
}

function applyCors(res: VercelRes) {
  for (const [name, value] of Object.entries(CORS_HEADERS)) {
    res.setHeader(name, value)
  }
}

function readBody(req: VercelReq): Record<string, unknown> | null {
  const raw = req.body
  if (!raw) return null
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, unknown>
    } catch {
      return null
    }
  }
  return raw as Record<string, unknown>
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  applyCors(res)

  if (req.method === 'GET') {
    // Parse query params from the URL (Node-style req needs manual parsing)
    const url = new URL(req.url ?? `http://localhost/?${new URLSearchParams(req.query as Record<string,string>).toString()}`)
    const userId = url.searchParams.get('userId')
    if (!userId) {
      res.status(400).json({ error: 'Missing query parameter: userId' })
      return
    }
    const dna = await fetchDNA(userId)
    res.status(200).json({ dna })
    return
  }

  if (req.method === 'POST') {
    const body = readBody(req) as {
      action?: 'assess' | 'feedback'
      userId?: string
      marketplace?: MarketplaceName
      product?: Record<string, unknown>
      feedbackTag?: QuickFeedbackTag
    } | null
    if (!body) {
      res.status(400).json({ error: 'Invalid JSON body' })
      return
    }
    if (!body.userId) {
      res.status(400).json({ error: 'Missing field: userId' })
      return
    }

    if (body.action === 'assess') {
      if (!body.product) {
        res.status(400).json({ error: 'Missing field: product' })
        return
      }
      const marketplace: MarketplaceName = body.marketplace ?? 'Marketplace A'
      const product = normaliseExtractedProduct(body.product, marketplace)
      const dna = await fetchDNA(body.userId)
      const assessment = evaluateProduct(product, dna.preferences)
      res.status(200).json({
        assessment,
        dna: { completeness: dna.completeness, preferenceCount: dna.preferences.length },
        unknownAttributes: assessment.unknownAttributes,
      })
      return
    }

    if (body.action === 'feedback') {
      if (!body.feedbackTag) {
        res.status(400).json({ error: 'Missing field: feedbackTag' })
        return
      }
      const validTags: QuickFeedbackTag[] = ['Too expensive', 'Too bulky', 'Wrong colour', 'Not my style', 'I like this', 'I prefer something lighter']
      if (!validTags.includes(body.feedbackTag)) {
        res.status(400).json({ error: `Invalid feedbackTag. Valid: ${validTags.join(', ')}` })
        return
      }
      const result = await processQuickFeedback(
        body.userId,
        body.feedbackTag,
        body.product ? normaliseExtractedProduct(body.product, body.marketplace ?? 'Marketplace A') : undefined,
      )
      if (result.error) {
        res.status(500).json({ error: result.error })
        return
      }
      res.status(200).json({
        ok: true,
        needsConfirmation: result.needsConfirmation,
        preference: result.preference,
      })
      return
    }

    res.status(400).json({ error: "Invalid action. Use 'assess' or 'feedback'" })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
}
