import type { Preference, Product } from '../../types'
import { getKeyValuePreference, logEvent, newPreference, savePreference } from '../../services/store'

export interface FeedbackOption {
  id: string
  label: string
  icon: string
  /** builds the candidate preference, or null if this feedback maps to no preference */
  build: (product: Product) => Candidate | null
}

export interface Candidate {
  preference: Preference
  message: string
}

function existingConflict(key: string): Preference | undefined {
  const existing = getKeyValuePreference(key)
  return existing && existing.source !== 'feedback' ? existing : undefined
}

function makeCandidate(
  partial: Parameters<typeof newPreference>[0],
  message: string,
  conflictKey?: string,
): Candidate | null {
  if (conflictKey && existingConflict(conflictKey)) {
    return {
      preference: newPreference(partial),
      message:
        `I noticed this conflicts with an explicit preference you've already set, so I won't change it silently. ` +
        `You can review or update it in the DNA Sanctuary. (${message})`,
    }
  }
  return { preference: newPreference(partial), message }
}

export const feedbackOptions: FeedbackOption[] = [
  {
    id: 'too-expensive',
    label: 'Too expensive',
    icon: '💸',
    build: (product) =>
      makeCandidate(
        {
          category: 'budget',
          key: 'budget.max',
          label: 'Maximum budget',
          value: Math.max(20, Math.round(product.price * 0.8)),
          source: 'feedback',
          confidence: 0.5,
          weight: 0.7,
          reason: `You said $${product.price} was too expensive for "${product.name}".`,
          status: 'pending',
        },
        `Should I aim for options under $${Math.max(20, Math.round(product.price * 0.8))}?`,
        'budget.max',
      ),
  },
  {
    id: 'too-bulky',
    label: 'Too bulky',
    icon: '📦',
    build: (product) =>
      makeCandidate(
        {
          category: 'functionality',
          key: 'functionality.lightweight',
          label: 'Prefers lightweight packs',
          value: true,
          source: 'feedback',
          confidence: 0.5,
          weight: 0.8,
          reason: `You said "${product.name}" (${product.attributes.weightKg ?? '?'} kg) felt bulky.`,
          status: 'pending',
        },
        'Should I remember that you prefer lightweight backpacks?',
        'functionality.lightweight',
      ),
  },
  {
    id: 'wrong-colour',
    label: 'Wrong colour',
    icon: '🎨',
    build: (product) => {
      const colour = product.attributes.colour
      if (!colour) return null
      return makeCandidate(
        {
          category: 'colour',
          key: 'colour.avoid',
          label: `Avoids ${colour}`,
          value: colour,
          source: 'feedback',
          confidence: 0.4,
          weight: 0.6,
          reason: `You disliked the ${colour} colour of "${product.name}".`,
          status: 'pending',
        },
        `Should I note that you're not fond of ${colour} products?`,
      )
    },
  },
  {
    id: 'not-my-style',
    label: 'Not my style',
    icon: '👔',
    build: (product) => {
      const style = product.attributes.style
      if (!style) return null
      return makeCandidate(
        {
          category: 'style',
          key: 'style.style',
          label: `Prefers non-${style} styles`,
          value: style === 'minimalist' ? 'casual' : 'minimalist',
          source: 'feedback',
          confidence: 0.4,
          weight: 0.7,
          reason: `You said "${product.name}" (${style} style) wasn't your style.`,
          status: 'pending',
        },
        `Want me to steer away from ${style} designs?`,
        'style.style',
      )
    },
  },
  {
    id: 'like-this',
    label: 'I like this',
    icon: '💜',
    build: (product) => {
      const style = product.attributes.style
      if (!style) return null
      return makeCandidate(
        {
          category: 'style',
          key: 'style.style',
          label: `Prefers ${style} style`,
          value: style,
          source: 'feedback',
          confidence: 0.5,
          weight: 0.8,
          reason: `You liked "${product.name}" (${style} style).`,
          status: 'pending',
        },
        `Should I make ${style} your preferred style?`,
        'style.style',
      )
    },
  },
  {
    id: 'prefer-lighter',
    label: 'I prefer something lighter',
    icon: '🪶',
    build: (product) =>
      makeCandidate(
        {
          category: 'functionality',
          key: 'functionality.lightweight',
          label: 'Prefers lightweight packs',
          value: true,
          source: 'feedback',
          confidence: 0.6,
          weight: 0.9,
          reason: `You said you prefer something lighter than "${product.name}".`,
          status: 'pending',
        },
        'Should I remember that you prefer lightweight backpacks?',
        'functionality.lightweight',
      ),
  },
]

export function applyCandidate(candidate: Candidate, product: Product | undefined) {
  savePreference(candidate.preference)
  logEvent({
    type: 'preference_update',
    productId: product?.id,
    marketplace: product?.marketplace,
    label: `Learned: ${candidate.preference.label}`,
  })
}
