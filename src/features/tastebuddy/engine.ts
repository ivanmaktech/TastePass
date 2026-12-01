import type { ChatMessage, Preference, Product } from '../../types'
import { matchProduct } from '../product-matching/engine'
import { getMessages, getPreferences, getProducts } from '../../services/store'

// Rule-based TasteBuddy engine (frontend-only stand-in for Gemini).
// Responses are grounded strictly in the user's stored DNA and actual
// product attributes — no invented specs, per PRD 5.6.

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

export function respond(input: string, context: ChatContext): string {
  const prefs = getPreferences().filter((p) => p.status === 'confirmed')
  const text = input.toLowerCase()

  // Preference-related
  if (/(what do you know|about me|my preferences|my dna|remember)/.test(text)) {
    return describeDNA(prefs)
  }

  // Product evaluation
  if (context.product && /(worth buying|good match|should i buy|suit|what about this|this product|this one|why.*match|evaluate|review)/.test(text)) {
    const result = matchProduct(context.product, prefs)
    if (result.matches.length === 0 && result.mismatches.length === 0) {
      return `I don't have enough preference data yet to assess "${context.product.name}" meaningfully. Add a few preferences in the DNA Sanctuary and I'll give you a real evaluation.`
    }
    let reply = `"${context.product.name}" scores ${result.score}% against your Shopping DNA.\n`
    if (result.matches.length) reply += `\nWhy it matches:\n` + result.matches.map((m) => `• ${m}`).join('\n')
    if (result.mismatches.length) reply += `\n\nPotential concerns:\n` + result.mismatches.map((m) => `• ${m}`).join('\n')
    if (result.unknowns.length) reply += `\n\nI'm missing some information: ${result.unknowns[0]}`
    return reply
  }

  // Find matches
  if (/(find|show|looking for|need|want|recommend|suggest)/.test(text)) {
    const all = getProducts()
    const scored = all
      .map((p) => ({ p, r: matchProduct(p, prefs) }))
      .sort((a, b) => b.r.score - a.r.score)
      .slice(0, 3)
    if (scored.length === 0) return "I couldn't find any products in the catalogues right now."
    return `Based on your Shopping DNA, here are my top picks across both marketplaces:\n` +
      scored.map((s, i) => `${i + 1}. ${s.p.name} (${s.p.marketplace === 'aurora' ? 'Aurora' : 'Nova'}) — ${s.r.score}% match, $${s.p.price}`).join('\n') +
      `\nYou can open each one from the Marketplace Realm.`
  }

  // Lighter request
  if (/(lighter|light|heavy|weight)/.test(text)) {
    const light = prefs.find((p) => p.key === 'functionality.lightweight')
    const lightweightProducts = getProducts()
      .filter((p) => p.attributes.weightKg != null)
      .sort((a, b) => (a.attributes.weightKg ?? 0) - (b.attributes.weightKg ?? 0))
      .slice(0, 3)
    return (
      (light ? 'I already know you prefer lightweight packs. ' : '') +
      `The lightest packs I know of:\n` +
      lightweightProducts.map((p) => `• ${p.name} — ${p.attributes.weightKg} kg ($${p.price})`).join('\n') +
      (light ? '' : `\nWould you like me to remember that you prefer lightweight backpacks? (Use the "I prefer something lighter" feedback on any product to confirm.)`)
    )
  }

  // Temporary intent detection (PRD 5.5): keep separate from permanent prefs
  if (/(trip|travel|going to|for a few days|three-day|holiday|vacation)/.test(text)) {
    return `Got it — I'll treat that as your current shopping intent for this search, not a permanent preference. For a trip, capacity and weight matter most. If you tell me something like "I always prefer lightweight backpacks", that's when I'll ask to save it to your DNA.`
  }

  // Compare
  if (/(compare|versus|vs\.?|difference)/.test(text)) {
    return `You can compare any two products using the "Compare" button in the Marketplace Realm — it shows price, attributes and match scores side by side, using your actual Shopping DNA.`
  }

  // Greetings
  if (/(hi|hello|hey|good (morning|afternoon|evening))/.test(text)) {
    return `Hey! I'm TasteBuddy 🤖 ${describeDNA(prefs)} Ask me "Is this worth buying?" on a product page, or "Find my match" any time.`
  }

  // Who are you
  if (/(who are you|what can you do|help)/.test(text)) {
    return `I'm TasteBuddy, your shopping companion. I can:\n• Explain why a product matches your DNA\n• Find products that suit you across Aurora Market and Nova Bazaar\n• Learn preferences from your feedback\nI only use your stored preferences and real product data — I never invent specs.`
  }

  // Fallback
  return `I'm not sure I follow. You can ask me things like:\n• "What do you know about my preferences?"\n• "Is this worth buying?" (on a product page)\n• "Find something lighter"\n• "Why is this a good match?"`
}

export function greetingMessage(): ChatMessage {
  return {
    id: `msg-greet-${Date.now()}`,
    role: 'assistant',
    text: `Hi, I'm TasteBuddy! 🤖 Your shopping companion across the TastePass universe. Ask me anything about your preferences or products — I'll always base my answers on your actual Shopping DNA.`,
    timestamp: Date.now(),
  }
}

export function historyMessages(): ChatMessage[] {
  return getMessages()
}
