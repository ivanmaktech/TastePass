/**
 * TastePass — TasteBuddy AI serverless function (Vercel /api/tastebuddy).
 *
 * Calls Gemini (gemini-2.5-flash) server-side only via process.env.GEMINI_API_KEY.
 * Follows PRD Section 5.6 behaviour rules:
 *  - Explain recommendations using ACTUAL product attributes only.
 *  - Explicitly highlight unknownAttributes (never invent specs).
 *  - Separate temporary shopping intent ("for a 3-day trip") from permanent
 *    preferences; permanent changes are only PROPOSED (proposedPreference)
 *    and require explicit user confirmation.
 *  - No sales pressure; respectful of corrections.
 *
 * If GEMINI_API_KEY is not configured, returns a graceful rule-based demo
 * response computed from real product data instead of crashing.
 */
import type { ShoppingDNA, TasteBuddyResponse, TasteBuddyState } from '../src/types/tastepass';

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
 * user's Shopping DNA. Used when GEMINI_API_KEY is not configured, so the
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
 * Ask Gemini to produce a structured TasteBuddyResponse. The system prompt
 * forbids inventing specs and requires unknownAttributes to be surfaced.
 *
 * Supports two providers, selected by env vars (both server-side only):
 *  - Gemini direct:  GEMINI_API_KEY (+ optional GEMINI_MODEL, default gemini-2.5-flash)
 *  - ILMU console:   ILMU_API_KEY (Gemini-compatible endpoint at api.ilmu.ai,
 *                     optional ILMU_MODEL, default ilmu-mini-v3.3)
 */
async function callGemini(req: TastebuddyRequest): Promise<TasteBuddyResponse | null> {
  const ilmuKey = process.env.ILMU_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const isIlmu = Boolean(ilmuKey);
  const apiKey = isIlmu ? ilmuKey : geminiKey;
  if (!apiKey) return null;

  const model = isIlmu
    ? (process.env.ILMU_MODEL ?? 'ilmu-mini-v3.3')
    : (process.env.GEMINI_MODEL ?? 'gemini-2.5-flash');
  const baseUrl = isIlmu
    ? 'https://api.ilmu.ai/gemini'
    : 'https://generativelanguage.googleapis.com';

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
    const res = await fetch(
      `${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            {
              role: 'user',
              parts: [{ text: `Context:\n${JSON.stringify(context)}\n\nUser message: ${req.message}` }],
            },
          ],
          generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const parsed = JSON.parse(text) as Partial<TasteBuddyResponse>;
    if (typeof parsed.reply !== 'string') return null;
    return {
      reply: parsed.reply,
      buddyState: parsed.buddyState ?? 'thinking',
      proposedPreference: parsed.proposedPreference ?? null,
    };
  } catch {
    return null;
  }
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  let body: TastebuddyRequest;
  try {
    body = (await req.json()) as TastebuddyRequest;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  if (!body.message || typeof body.message !== 'string') {
    return new Response(JSON.stringify({ error: 'Missing required field: message' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  try {
    const result = (await callGemini(body)) ?? buildDemoResponse(body);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    // Last-resort graceful response: never 500 on a missing key or upstream hiccup.
    const fallback = buildDemoResponse(body);
    return new Response(JSON.stringify({ ...fallback, _error: err instanceof Error ? err.message : 'unknown' }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
}
