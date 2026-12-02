import type { ChatMessage, Preference, Product } from '../../types'
import { matchProduct } from '../product-matching/engine'
import { getMessages, getPreferences, getProducts, newPreference, savePreference } from '../../services/store'

// Rule-based TasteBuddy engine (frontend-only stand-in for Gemini).
// Responses are grounded strictly in the user's stored DNA and real
// product attributes — no invented specs, per PRD 5.6.
// Some replies carry actions: clickable product cards, preference
// proposals, or navigation requests rendered by the chat UI.

export interface ChatAction {
  type: 'product' | 'proposal' | 'navigate'
  products?: Product[]
  proposal?: { preference: Preference }
  navigateTo?: string
}

export interface ChatReply {
  text: string
  actions?: ChatAction[]
}

export interface ChatContext {
  product?: Product
  marketplaceName?: string
}

function describeDNA(prefs: Preference[]): string {
  if (prefs.length === 0) return "Your Shopping DNA is empty so far — take the onboarding quiz in the DNA Sanctuary so I can personalise things!"
  const style = prefs.find((p) => p.key === 'style.style')
  const colour = prefs.find((p) => p.key === 'colour.colour')
  const max = prefs.find((p) => p.key === 'budget.max')
  const light = prefs.find((p) => p.key === 'functionality.lightweight')
  const parts: string[] = []
  if (style) parts.push(`a ${style.value} style`)
  if (colour) parts.push(`${colour.value} colours`)
  if (max) parts.push(`a budget up to $${max.value}`)
  if (light) parts.push('lightweight designs')
  const inferred = prefs.filter((p) => p.source === 'feedback').length
  return `From your Shopping DNA I know you like ${parts.join(', ')}. You have ${prefs.length} preference${prefs.length === 1 ? '' : 's'} stored (${inferred} learned from your feedback).`
}

/** Try to extract "I always/usually prefer X" style statements into a proposal. */
function tryProposal(text: string): ChatAction | null {
  const m = text.match(/(?:prefer|like|always want|usually want)\s+(?:a\s+|an\s+)?([a-z]+)/)
  if (!m) return null
  const word = m[1]
  const map: Record<string, { partial: Omit<Preference, 'id' | 'userId' | 'createdAt' | 'updatedAt'> }> = {
    lightweight: {
      partial: { category: 'functionality', key: 'functionality.lightweight', label: 'Prefers lightweight packs', value: true, source: 'conversation', confidence: 0.7, weight: 0.8, reason: 'You said you prefer lightweight backpacks in conversation.', status: 'pending' },
    },
    minimal: {
      partial: { category: 'style', key: 'style.style', label: 'Prefers minimalist style', value: 'minimalist', source: 'conversation', confidence: 0.7, weight: 0.8, reason: 'You said you always prefer minimalist designs.', status: 'pending' },
    },
    minimalist: {
      partial: { category: 'style', key: 'style.style', label: 'Prefers minimalist style', value: 'minimalist', source: 'conversation', confidence: 0.7, weight: 0.8, reason: 'You said you always prefer minimalist designs.', status: 'pending' },
    },
    sporty: {
      partial: { category: 'style', key: 'style.style', label: 'Prefers sporty style', value: 'sporty', source: 'conversation', confidence: 0.7, weight: 0.8, reason: 'You said you always prefer sporty designs.', status: 'pending' },
    },
    waterproof: {
      partial: { category: 'functionality', key: 'functionality.waterproof', label: 'Prefers waterproof gear', value: true, source: 'conversation', confidence: 0.7, weight: 0.8, reason: 'You said you always prefer waterproof materials.', status: 'pending' },
    },
    black: {
      partial: { category: 'colour', key: 'colour.colour', label: 'Prefers black', value: 'black', source: 'conversation', confidence: 0.7, weight: 0.7, reason: 'You said you always prefer black products.', status: 'pending' },
    },
  }
  const hit = map[word]
  if (!hit) return null
  return { type: 'proposal', proposal: { preference: newPreference(hit.partial) } }
}

export function respond(input: string, context: ChatContext): ChatReply {
  const prefs = getPreferences().filter((p) => p.status === 'confirmed')
  const text = input.toLowerCase()

  // Preference-related
  if (/(what do you know|about me|my preferences|my dna|remember)/.test(text)) {
    const pending = getPreferences().filter((p) => p.status === 'pending').length
    return {
      text: describeDNA(prefs) + (pending > 0 ? `\n\nYou also have ${pending} learned preference${pending === 1 ? '' : 's'} awaiting confirmation in the Discovery Garden.` : ''),
    }
  }

  // "always/usually prefer X" — persistent preference proposal
  if (/(always|usually).*(prefer|like)|^(?:i\s+)?(?:always\s+)?prefer\s+\w+/.test(text)) {
    const action = tryProposal(text)
    if (action) {
      return {
        text: `That sounds like a lasting preference — should I save it to your Shopping DNA? It will apply across both marketplaces.`,
        actions: [action],
      }
    }
  }

  // Product evaluation
  if (context.product && /(worth buying|good match|should i buy|suit|what about this|this product|this one|why.*match|evaluate|review)/.test(text)) {
    const result = matchProduct(context.product, prefs)
    if (result.matches.length === 0 && result.mismatches.length === 0) {
      return { text: `I don't have enough preference data yet to assess "${context.product.name}" meaningfully. Add a few preferences in the DNA Sanctuary and I'll give you a real evaluation.` }
    }
    let reply = `"${context.product.name}" scores ${result.score}% against your Shopping DNA.\n`
    if (result.matches.length) reply += `\nWhy it matches:\n` + result.matches.map((m) => `• ${m}`).join('\n')
    if (result.mismatches.length) reply += `\n\nPotential concerns:\n` + result.mismatches.map((m) => `• ${m}`).join('\n')
    if (result.unknowns.length) reply += `\n\nI'm missing some information: ${result.unknowns[0]}`
    return { text: reply, actions: [{ type: 'product', products: [context.product] }] }
  }

  // Find matches — with price filter support ("under $X / RM X")
  if (/(find|show|looking for|need|want|recommend|suggest|search)/.test(text)) {
    const priceMatch = text.match(/(?:under|below|less than|max|budget)\s*(?:rm|\$|usd)?\s*(\d+)/)
    const maxPrice = priceMatch ? Number(priceMatch[1]) : undefined
    let all = getProducts()
    if (maxPrice != null) all = all.filter((p) => p.price <= maxPrice)
    const scored = all
      .map((p) => ({ p, r: matchProduct(p, prefs) }))
      .sort((a, b) => b.r.score - a.r.score)
      .slice(0, 3)
    if (scored.length === 0) return { text: "I couldn't find products matching that — try a different budget." }
    return {
      text:
        `Based on your Shopping DNA${maxPrice != null ? ` and a budget under $${maxPrice}` : ''}, here are my top picks:` +
        scored.map((s, i) => `\n${i + 1}. ${s.p.name} — ${s.r.score}% match · $${s.p.price}`).join('') +
        `\nTap a card to open its details.`,
      actions: [{ type: 'product', products: scored.map((s) => s.p) }],
    }
  }

  // Lighter request
  if (/(lighter|light|heavy|weight)/.test(text)) {
    const light = prefs.find((p) => p.key === 'functionality.lightweight')
    const lightweightProducts = getProducts()
      .filter((p) => p.attributes.weightKg != null)
      .sort((a, b) => (a.attributes.weightKg ?? 0) - (b.attributes.weightKg ?? 0))
      .slice(0, 3)
    return {
      text:
        (light ? 'I already know you prefer lightweight packs. ' : '') +
        `The lightest packs I know of:` +
        lightweightProducts.map((p) => `\n• ${p.name} — ${p.attributes.weightKg} kg ($${p.price})`).join(''),
      actions: light ? [{ type: 'product', products: lightweightProducts }] : [{ type: 'proposal', proposal: { preference: newPreference({
        category: 'functionality', key: 'functionality.lightweight', label: 'Prefers lightweight packs', value: true,
        source: 'conversation', confidence: 0.6, weight: 0.8, reason: 'You asked for something lighter — want me to remember this?', status: 'pending',
      }) } }],
    }
  }

  // Compare
  if (/(compare|versus|vs\.?|difference)/.test(text)) {
    return {
      text: `Pick any two products with the ⚖️ button in the Marketplace Realm and I'll show you a side-by-side comparison — price, specs and match scores. Or ask me to "find backpacks" and tap two cards to compare.`,
      actions: [{ type: 'navigate', navigateTo: '/marketplace' }],
    }
  }

  // Temporary intent detection (PRD 5.5): keep separate from permanent prefs
  if (/(trip|travel|going to|for a few days|three-day|holiday|vacation)/.test(text)) {
    return { text: `Got it — I'll treat that as your current shopping intent for this search, not a permanent preference. For a trip, capacity and weight matter most. If you tell me something like "I always prefer lightweight backpacks", that's when I'll ask to save it to your DNA.` }
  }

  // Greetings
  if (/(hi|hello|hey|good (morning|afternoon|evening))/.test(text)) {
    return { text: `Hey! I'm TasteBuddy 🤖 ${describeDNA(prefs)} Ask me "Is this worth buying?" on a product page, or "Find my match" any time.` }
  }

  // Who are you
  if (/(who are you|what can you do|help)/.test(text)) {
    return { text: `I'm TasteBuddy, your shopping companion. I can:\n• Explain why a product matches your DNA\n• Find products that suit you (even under a budget — try "find backpacks under 100")\n• Learn preferences from chat — say "I always prefer lightweight"\nI only use your stored preferences and real product data — I never invent specs.` }
  }

  // Fallback
  return {
    text: `I'm not sure I follow. You can ask me things like:\n• "What do you know about my preferences?"\n• "Is this worth buying?" (on a product)\n• "Find backpacks under $100"\n• "I always prefer lightweight"`,
  }
}

export function saveProposal(pref: Preference) {
  savePreference(pref)
}

export function greetingMessage(): ChatMessage {
  return {
    id: `msg-greet-${Date.now()}`,
    role: 'assistant',
    text: `Hi, I'm TasteBuddy! 🤖 Your shopping companion across the TastePass universe. Ask me about your preferences or any product — I always answer from your real Shopping DNA.`,
    timestamp: Date.now(),
  }
}

export function historyMessages(): ChatMessage[] {
  return getMessages()
}
