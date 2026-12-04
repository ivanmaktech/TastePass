/**
 * TastePass — TasteBuddy AI serverless function (Vercel /api/tastebuddy).
 *
 * Calls the Ilmu API (ilmu-mini-v3.3, OpenAI-compatible endpoint) server-side
 * only via process.env.ILMU_API_KEY.
 * Follows PRD Section 5.6 behaviour rules:
 *  - Explain recommendations using ACTUAL product attributes only.
 *  - Explicitly highlight unknownAttributes (never invent specs).
 *  - Separate temporary shopping intent ("for a 3-day trip") from permanent
 *    preferences; permanent changes are only PROPOSED (proposedPreference)
 *    and require explicit user confirmation.
 *  - No sales pressure; respectful of corrections.
 *
 * If ILMU_API_KEY is not configured, returns a graceful rule-based demo
 * response computed from real product data instead of crashing.
 */
import type { PreferenceRecord, ShoppingDNA, TasteBuddyResponse } from '../src/types/tastepass';
import { createClient } from '@supabase/supabase-js';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

/** Result of the upstream ILMU call: a parsed response or why it failed. */
type IlmuResult = { response: TasteBuddyResponse | null; reason: string }

interface TastebuddyRequest {
  message: string;
  userId?: string;
  budgetFilter?: number;
  catalogItems?: Array<{ title: string; price: number; brand: string; style: string | null; colour: string | null; features: string[] }> | null;
  shoppingDNA?: ShoppingDNA | null;
  currentProduct?: {
    id?: string;
    title?: string;
    brand?: string;
    price?: number | null;
    style?: string | null;
    colour?: string | null;
    weight_grams?: number | null;
    material?: string | null;
    durability_rating?: string | null;
    capacity_liters?: number | null;
    features?: string[];
    unknownAttributes?: string[];
    matchScore?: number;
    matchedReasons?: string[];
    mismatches?: string[];
  } | null;
  marketplace?: string | null;
}

/** Server-side Supabase client for catalog reads (service key stays on the server). */
function getServerSupabase() {
  const url = (process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL)?.trim().replace(/^["']|["']$/g, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.VITE_SUPABASE_ANON_KEY)?.trim().replace(/^["']|["']$/g, '');
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Fetch the relevant catalog items for find/recommend-style messages. */
async function getCatalogContext(message: string): Promise<{ items: Array<{ title: string; price: number; brand: string; style: string | null; colour: string | null; features: string[] }>; matchedBudget?: number }> {
  const sb = getServerSupabase();
  const priceMatch = message.match(/(?:under|below|less than|max|budget)\s*(?:rm|\$|usd)?\s*(\d+)/i);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : undefined;
  if (!sb) return { items: [] };
  let query = sb.from('products').select('title, price, brand, style, colour, features').order('price', { ascending: true }).limit(8);
  if (maxPrice != null && isFinite(maxPrice)) query = query.lte('price', maxPrice);
  const { data, error } = await query;
  if (error || !data) return { items: [] };
  const items = (data as Array<Record<string, unknown>>).map((d) => ({
    title: String(d.title),
    price: Number(d.price),
    brand: String(d.brand),
    style: d.style ? String(d.style) : null,
    colour: d.colour ? String(d.colour) : null,
    features: Array.isArray(d.features) ? (d.features as string[]) : [],
  }));
  return { items, matchedBudget: maxPrice };
}

/** Offline fallback — still data-driven: uses real catalog items and DNA summary. */
function buildDemoResponse(req: TastebuddyRequest, ilmuReason?: string): TasteBuddyResponse {
  const prefs = req.shoppingDNA?.preferences ?? []
  const prefNames = [...new Set(prefs.map((p) => String(p.value).toLowerCase()))].slice(0, 4)
  const lines: string[] = []
  lines.push(ilmuReason
      ? `(offline mode — ILMU error: ${ilmuReason})`
      : `(offline mode — the AI service isn't reachable right now)`)
  if (req.currentProduct) {
    const p = req.currentProduct
    lines.push(`Looking at "${p.title ?? 'this product'}"${p.price != null ? ` at RM ${p.price}` : ''}.`)
    if (typeof p.matchScore === 'number') lines.push(`Personal match score: ${p.matchScore}%.`)
    if (p.matchedReasons && p.matchedReasons.length) lines.push(`Why it may suit you: ${p.matchedReasons.join('; ')}.`)
    if (p.mismatches && p.mismatches.length) lines.push(`Potential concerns: ${p.mismatches.join('; ')}.`)
    if (p.unknownAttributes && p.unknownAttributes.length) lines.push(`Note: no info on ${p.unknownAttributes.join(', ')} for this product, so it isn't included in the score.`)
  } else if (req.catalogItems && req.catalogItems.length > 0) {
    lines.push(`Here are some backpacks from the catalog${req.budgetFilter ? ` under RM ${req.budgetFilter}` : ''}:`)
    req.catalogItems.slice(0, 5).forEach((item, i) => lines.push(`${i + 1}. ${item.title} — RM ${item.price} (${item.brand})`))
    if (prefNames.length) lines.push(`Based on your preferences (${prefNames.join(', ')}), tap any product card in Marketplace Realm and I'll assess how well it fits you.`)
    else lines.push(`Tap any product card in Marketplace Realm and I'll assess how well it fits your Shopping DNA.`)
  } else {
    lines.push(prefs.length
      ? `I know ${prefs.length} preferences about your shopping style. Open a product in Marketplace Realm and I'll evaluate it for you.`
      : `Your Shopping DNA is empty so far — take the onboarding quiz in the DNA Sanctuary so I can personalise recommendations.`)
  }
  return { reply: lines.join('\n'), buddyState: 'thinking', proposedPreference: null }
}

async function callIlmu(req: TastebuddyRequest): Promise<IlmuResult | null> {
  // Trim whitespace and strip accidental surrounding quotes from env values
  // (copy-pasting keys into Vercel often adds quotes or trailing spaces).
  const sanitize = (v: string | undefined) => v?.trim().replace(/^["']|["']$/g, '') || '';
  const apiKey = sanitize(process.env.ILMU_API_KEY);
  const baseUrl = sanitize(process.env.ILMU_BASE_URL) || 'https://api.ilmu.ai/anthropic';
  const model = sanitize(process.env.ILMU_MODEL) || 'ilmu-glm-5.3';
  if (!apiKey) {
    console.error('ILMU_API_KEY is not configured — TasteBuddy falls back to offline mode');
    return { response: null, reason: 'missing ILMU_API_KEY' };
  }

  const systemPrompt = `You are TasteBuddy, a friendly shopping companion for the TastePass app.
Rules you MUST follow:
- Explain product assessments using ONLY the actual attributes provided. Never invent specifications.
- Explicitly mention attributes marked unknown (unknownAttributes) and say they are excluded from scoring.
- Never pressure the user to buy. No aggressive sales language.
- Distinguish temporary shopping intent (e.g. "for a 3-day trip") from permanent preferences. Only propose a permanent preference update when the user clearly states a lasting preference (e.g. "I always prefer lightweight backpacks").
- If you detect a permanent preference, return it as proposedPreference and ask the user to confirm. Never claim it was saved.
- If the user asks to find/recommend products, refer to the catalog items in the context and mention concrete titles and prices from them.
- If the user asks whether something suits their preferences while no specific product is open, naturally summarize how their Shopping DNA relates to the catalog items provided, then ask them to tap on any product card in Marketplace Realm or Discovery Garden so you can evaluate that specific item.
- If the user is correcting you, respect the correction.
Return STRICT JSON with this shape: {"reply": string, "buddyState": "idle"|"greeting"|"thinking"|"happy"|"surprised"|"concerned", "proposedPreference": {"category": "Style"|"Colour"|"Budget"|"Quality"|"Functionality"|"Shopping Behaviour", "preference_key": string, "value": string, "confidence": number, "reason": string} | null}`;

  const context = {
    shoppingDNA: req.shoppingDNA
      ? {
          preferences: req.shoppingDNA.preferences.map((p) => ({
            category: p.category,
            key: p.preference_key,
            value: p.value,
            type: p.preference_type,
            confidence: p.confidence,
          })),
          completeness: req.shoppingDNA.completeness,
        }
      : null,
    marketplace: req.marketplace ?? null,
    currentProduct: req.currentProduct ?? null,
    catalogItems: req.catalogItems ?? null,
    budgetFilter: req.budgetFilter ?? null,
  };

  try {
    const res = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: `Context:\n${JSON.stringify(context)}\n\nUser message: ${req.message}\n\nRespond with STRICT JSON only.`,
          },
        ],
        temperature: 0.4,
      }),
      // 25s: allows for cold starts + full LLM inference without aborting early.
      // Vercel maxDuration is 60s, so this stays well inside the function budget.
      signal: AbortSignal.timeout(25000),
    });
    if (res.status === 429 || res.status === 503 || res.status === 504) {
      const errBody = await res.text().catch(() => '');
      console.error(`ILMU upstream ${res.status}: ${errBody.slice(0, 300)}`);
      return { response: null, reason: `ILMU error: HTTP ${res.status} (rate limited / overloaded)` };
    }
    if (res.status === 429 || res.status === 503 || res.status === 504) {
      const errBody = await res.text().catch(() => '');
      console.error(`ILMU upstream ${res.status}: ${errBody.slice(0, 300)}`);
      return { response: null, reason: `ILMU error: HTTP ${res.status} (rate limited / overloaded)` };
    }
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      // Extract the upstream's own short message if present (e.g. "API key is inactive")
      let short = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(errBody) as { error?: { message?: string; type?: string } };
        if (parsed.error?.message) short = `HTTP ${res.status} — ${parsed.error.message}`;
      } catch { /* keep status-only */ }
      console.error(`ILMU upstream ${res.status}: ${errBody.slice(0, 300)}`);
      return { response: null, reason: short };
    }
    const data = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    // Anthropic Messages API: text lives in content blocks of type "text"
    const text = data.content?.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('') || '';
    if (!text) return { response: null, reason: 'ILMU returned an empty response' };
    // Tolerate models that wrap JSON in code fences.
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) return { response: null, reason: 'ILMU returned non-JSON content' };
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as Partial<TasteBuddyResponse>;
    if (typeof parsed.reply !== 'string') return { response: null, reason: 'ILMU response missing reply field' };
    return {
      response: {
        reply: parsed.reply,
        buddyState: parsed.buddyState ?? 'thinking',
        proposedPreference: parsed.proposedPreference ?? null,
      },
      reason: '',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('ILMU request failed:', msg);
    return { response: null, reason: `ILMU request failed: ${msg.slice(0, 120)}` };
  }
}

// Vercel standard Node.js handler signature: (req, res) => void.
// The previous Web-Fetch style (returning a `Response`) caused Vercel to log
// "default export returned a 'Response'" and hang until the 60s timeout —
// responses MUST be sent via res.status(...).json(...) instead.
type VercelReq = {
  method?: string
  body?: unknown
  headers?: Record<string, string | string[] | undefined>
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

/** Safely read the request body whether Vercel parsed it or passed a raw string. */
function readBody(req: VercelReq): TastebuddyRequest | null {
  const raw = req.body
  if (!raw) return null
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as TastebuddyRequest
    } catch {
      return null
    }
  }
  return raw as TastebuddyRequest
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  applyCors(res)

  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const body = readBody(req)
  if (!body) {
    res.status(400).json({ error: 'Invalid JSON body' })
    return
  }

  // Sanitize: coerce the message to a clean string and strip null/undefined extras
  // so malformed turn-2+ payloads (extra fields, null values) never cause a 400/500.
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : ''
  if (!message) {
    res.status(400).json({ error: 'Missing required field: message' })
    return
  }
  body.message = message
  // Sanitize shoppingDNA preferences: keep only clean known-shape entries.
  if (body.shoppingDNA && Array.isArray(body.shoppingDNA.preferences)) {
    body.shoppingDNA.preferences = body.shoppingDNA.preferences
      .filter((p) => p && typeof p === 'object' && typeof p.value !== 'undefined' && p.value !== null)
      .map((p) => ({
        category: String(p.category ?? 'Shopping Behaviour'),
        preference_key: String(p.preference_key ?? 'unknown'),
        value: String(p.value),
        preference_type: p.preference_type === 'inferred' ? 'inferred' : 'explicit',
        confidence: typeof p.confidence === 'number' && isFinite(p.confidence) ? p.confidence : 0.5,
      })) as PreferenceRecord[]
  }
  if (body.currentProduct && typeof body.currentProduct !== 'object') body.currentProduct = null

  try {
    // Always fetch catalog context so find/recommend queries and the no-product
    // case both get real items from the database (never hardcoded strings).
    const { items, matchedBudget } = await getCatalogContext(message)
    body.catalogItems = items
    if (matchedBudget) body.budgetFilter = matchedBudget

    const ilmu = await callIlmu(body);
    const result = ilmu?.response ?? buildDemoResponse(body, ilmu?.reason || undefined);
    res.status(200).json(result)
  } catch (err) {
    // Last-resort graceful response: never 500 on a missing key or upstream hiccup.
    const fallback = buildDemoResponse(body);
    res.status(200).json({ ...fallback, _error: err instanceof Error ? err.message : 'unknown' })
  }
}
