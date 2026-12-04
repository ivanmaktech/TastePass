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
import type { PreferenceRecord, ShoppingDNA, TasteBuddyResponse, TasteBuddyState } from '../src/types/tastepass';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

interface TastebuddyRequest {
  message: string;
  userId?: string;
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

/** Temporary-intent phrases that must NOT be stored as permanent preferences. */
const TEMPORARY_INTENT_PATTERNS = [
  /\bfor (a|an|this|my)\b.*\b(trip|holiday|vacation|travel|hike|event)\b/i,
  /\b\d+[- ]?day\b/i,
  /\bthis week(end)?\b/i,
  /\bjust (for|this)\b/i,
  /\bneed(ed)? (a|an|one)\b/i,
];

const PERMANENT_PREFERENCE_PATTERNS = [
  /\bi (always|usually|generally|prefer|like|love|hate|dislike|avoid)\b/i,
  /\bdon'?t like\b/i,
  /\bnever\b/i,
];

function detectBuddyState(message: string): TasteBuddyState {
  if (/\?|how|what|why|which|is this/i.test(message)) return 'thinking';
  if (/\bthank|great|nice|love\b/i.test(message)) return 'happy';
  if (/\bconfus|wrong|bad|worried|expensive\b/i.test(message)) return 'concerned';
  return 'greeting';
}

/**
 * Rule-based fallback response using ONLY real product attributes and the
 * user's Shopping DNA. Used when ILMU_API_KEY is not configured, so the
 * demo never crashes and never fabricates data.
 */
function buildDemoResponse(req: TastebuddyRequest): TasteBuddyResponse {
  const p = req.currentProduct;
  const prefs = req.shoppingDNA?.preferences ?? [];
  const lines: string[] = [];

  if (p) {
    lines.push(`Looking at "${p.title}" by ${p.brand}${p.price != null ? ` at RM ${p.price}` : ''}.`);
    if (typeof p.matchScore === 'number') {
      lines.push(`Personal match score: ${p.matchScore}%.`);
    }
    if (p.matchedReasons && p.matchedReasons.length > 0) {
      lines.push(`Why it may suit you: ${p.matchedReasons.join('; ')}.`);
    }
    if (p.mismatches && p.mismatches.length > 0) {
      lines.push(`Potential concerns: ${p.mismatches.join('; ')}.`);
    }
    if (p.unknownAttributes && p.unknownAttributes.length > 0) {
      lines.push(`Note: we don't have information on ${p.unknownAttributes.join(', ')} for this product, so it isn't included in the score.`);
    }
    lines.push('This is based on your saved preferences — you decide what fits best.');
  } else {
    if (prefs.length > 0) {
      const sample = prefs.slice(0, 3).map((pref) => `${pref.value.toLowerCase()} (${pref.category.toLowerCase()})`);
      lines.push(`I know ${prefs.length} preference${prefs.length === 1 ? '' : 's'} about your shopping style, including: ${sample.join(', ')}.`);
    } else {
      lines.push('I don\'t know your preferences yet — visit the DNA Sanctuary to build your Shopping DNA, then I can assess products for you.');
    }
    lines.push('Ask me "Does this suit my preferences?" while viewing a product for a personalised assessment.');
  }

  // Temporary intent vs permanent preference explanation (PRD 5.5).
  const isTemporary = TEMPORARY_INTENT_PATTERNS.some((rx) => rx.test(req.message));
  const looksPermanent = PERMANENT_PREFERENCE_PATTERNS.some((rx) => rx.test(req.message));
  if (isTemporary && !looksPermanent) {
    lines.push('I\'ll treat that as a temporary shopping intent for now, not a permanent preference.');
  }

  return { reply: lines.join(' '), buddyState: detectBuddyState(req.message), proposedPreference: null };
}

/**
 * Ask Ilmu (ilmu-mini-v3.3, OpenAI-compatible chat completions) to produce a
 * structured TasteBuddyResponse. The system prompt forbids inventing specs
 * and requires unknownAttributes to be surfaced.
 */
async function callIlmu(req: TastebuddyRequest): Promise<TasteBuddyResponse | null> {
  // Trim whitespace and strip accidental surrounding quotes from env values
  // (copy-pasting keys into Vercel often adds quotes or trailing spaces).
  const sanitize = (v: string | undefined) => v?.trim().replace(/^["']|["']$/g, '') || '';
  const apiKey = sanitize(process.env.ILMU_API_KEY);
  const baseUrl = sanitize(process.env.ILMU_BASE_URL) || 'https://api.ilmu.ai';
  if (!apiKey) {
    console.error('ILMU_API_KEY is not configured — TasteBuddy falls back to offline mode');
    return null;
  }

  const systemPrompt = `You are TasteBuddy, a friendly shopping companion for the TastePass app.
Rules you MUST follow:
- Explain product assessments using ONLY the actual attributes provided. Never invent specifications.
- Explicitly mention attributes marked unknown (unknownAttributes) and say they are excluded from scoring.
- Never pressure the user to buy. No aggressive sales language.
- Distinguish temporary shopping intent (e.g. "for a 3-day trip") from permanent preferences. Only propose a permanent preference update when the user clearly states a lasting preference (e.g. "I always prefer lightweight backpacks").
- If you detect a permanent preference, return it as proposedPreference and ask the user to confirm. Never claim it was saved.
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
  };

  try {
    const res = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'ilmu-mini-v3.3',
        messages: [
          { role: 'system', content: systemPrompt },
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
      return null;
    }
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`ILMU upstream ${res.status}: ${errBody.slice(0, 300)}`);
      return null;
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (!text) return null;
    // Tolerate models that wrap JSON in code fences.
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) return null;
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as Partial<TasteBuddyResponse>;
    if (typeof parsed.reply !== 'string') return null;
    return {
      reply: parsed.reply,
      buddyState: parsed.buddyState ?? 'thinking',
      proposedPreference: parsed.proposedPreference ?? null,
    };
  } catch (err) {
    console.error('ILMU request failed:', err instanceof Error ? err.message : err);
    return null;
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
    const result = (await callIlmu(body)) ?? buildDemoResponse(body);
    res.status(200).json(result)
  } catch (err) {
    // Last-resort graceful response: never 500 on a missing key or upstream hiccup.
    const fallback = buildDemoResponse(body);
    res.status(200).json({ ...fallback, _error: err instanceof Error ? err.message : 'unknown' })
  }
}
