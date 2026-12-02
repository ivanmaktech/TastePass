import type { MatchFactor, MatchResult, Preference, Product } from '../../types'

// Deterministic matching engine (PRD Part 7).
// Score = Sum(weight × attributeMatch) / Sum(applicable weights) × 100
// Missing product attributes are excluded from the denominator and are
// reported as unknowns — never treated as matches.

interface WeightConfig {
  style: number
  budget: number
  colour: number
  functionality: number
  quality: number
}

export const defaultWeights: WeightConfig = {
  style: 0.25,
  budget: 0.25,
  colour: 0.2,
  functionality: 0.2,
  quality: 0.1,
}

export function getWeights(preferences: Preference[]): WeightConfig {
  // Allow the user's priority weights to scale the defaults.
  const categoryWeight = (cat: string, fallback: number) => {
    const prefs = preferences.filter((p) => p.category === cat)
    if (prefs.length === 0) return fallback
    const avg = prefs.reduce((sum, p) => sum + p.weight, 0) / prefs.length
    return fallback * (0.5 + avg) // 0.5x..1.5x based on importance
  }
  return {
    style: categoryWeight('style', defaultWeights.style),
    budget: categoryWeight('budget', defaultWeights.budget),
    colour: categoryWeight('colour', defaultWeights.colour),
    functionality: categoryWeight('functionality', defaultWeights.functionality),
    quality: categoryWeight('quality', defaultWeights.quality),
  }
}

function keyValue(prefs: Preference[], key: string): string | number | boolean | undefined {
  const pref = prefs.find((p) => p.key === key && p.status === 'confirmed')
  return pref?.value
}

function normalise(v: unknown): string {
  return String(v).toLowerCase().trim()
}

export function matchProduct(product: Product, preferences: Preference[]): MatchResult {
  const weights = getWeights(preferences)
  const factors: MatchFactor[] = []
  let weightedSum = 0
  let applicable = 0

  const add = (
    label: string,
    weight: number,
    value: number, // 0..1, or -1 when unknown
    detailMatch: string,
    detailMismatch: string,
    detailUnknown: string,
  ) => {
    if (value < 0) {
      factors.push({ label, status: 'unknown', detail: detailUnknown })
      return // excluded from denominator
    }
    applicable += weight
    weightedSum += weight * value
    factors.push({
      label,
      status: value >= 0.75 ? 'match' : value < 0.35 ? 'mismatch' : 'unknown',
      detail: value >= 0.75 ? detailMatch : value < 0.35 ? detailMismatch : detailUnknown,
    })
  }

  // --- Style ---
  const prefStyle = keyValue(preferences, 'style.style')
  if (prefStyle != null && product.attributes.style != null) {
    add(
      'Style',
      weights.style,
      normalise(prefStyle) === normalise(product.attributes.style) ? 1 : 0,
      `${product.attributes.style} design matches your preferred style.`,
      `Styled "${product.attributes.style}" but you prefer ${prefStyle}.`,
      '',
    )
  } else {
    add('Style', weights.style, -1, '', '', prefStyle == null
      ? 'No style preference set.'
      : 'Product style is not specified.')
  }

  // --- Budget ---
  const prefMax = keyValue(preferences, 'budget.max')
  const prefIdeal = keyValue(preferences, 'budget.ideal')
  if (prefMax != null) {
    const max = Number(prefMax)
    const ideal = prefIdeal != null ? Number(prefIdeal) : max * 0.7
    const price = product.price
    let value: number
    let detail: string
    if (price <= ideal) {
      value = 1
      detail = `Within your ideal budget ($${ideal} or less) at $${price}.`
    } else if (price <= max) {
      value = 0.6
      detail = `Above your ideal ($${ideal}) but within your $${max} maximum.`
    } else {
      value = 0
      detail = `$${price} exceeds your $${max} budget maximum.`
    }
    add('Budget', weights.budget, value, detail, detail, '')
  } else {
    add('Budget', weights.budget, -1, '', '', 'No budget preference set.')
  }

  // --- Colour ---
  const prefColour = keyValue(preferences, 'colour.colour')
  if (prefColour != null && product.attributes.colour != null) {
    const same = normalise(prefColour) === normalise(product.attributes.colour)
    add(
      'Colour',
      weights.colour,
      same ? 1 : 0,
      `Comes in ${product.attributes.colour} — your preferred colour.`,
      `Coloured ${product.attributes.colour}, but you prefer ${prefColour}.`,
      '',
    )
  } else {
    add('Colour', weights.colour, -1, '', '', prefColour == null
      ? 'No colour preference set.'
      : 'Product colour is not specified.')
  }

  // --- Functionality (lightweight, waterproof, laptop sleeve) ---
  {
    const checks: { ok: boolean | null; weight: number; label: string; want: string }[] = []
    const prefLight = keyValue(preferences, 'functionality.lightweight')
    if (prefLight === true) {
      checks.push({
        ok: product.attributes.weightKg != null ? product.attributes.weightKg <= 1.0 : null,
        weight: 0.4,
        label: 'Lightweight',
        want: 'under 1.0 kg',
      })
    }
    const prefWater = keyValue(preferences, 'functionality.waterproof')
    if (prefWater === true) {
      checks.push({
        ok: product.attributes.waterproof ?? null,
        weight: 0.3,
        label: 'Waterproof',
        want: 'waterproof materials',
      })
    }
    const prefLaptop = keyValue(preferences, 'functionality.laptopSleeve')
    if (prefLaptop === true) {
      checks.push({
        ok: product.attributes.laptopSleeve ?? null,
        weight: 0.3,
        label: 'Laptop sleeve',
        want: 'a padded laptop sleeve',
      })
    }
    if (checks.length === 0) {
      add('Functionality', weights.functionality, -1, '', '', 'No functionality preferences set.')
    } else {
      let funcSum = 0
      let funcApplicable = 0
      for (const check of checks) {
        if (check.ok == null) continue // unknown — excluded
        funcApplicable += check.weight
        if (check.ok) funcSum += check.weight
      }
      if (funcApplicable === 0) {
        add('Functionality', weights.functionality, -1, '', '',
          `You want ${checks.map((c) => c.want).join(', ')}, but the product doesn't state this.`)
      } else {
        const value = funcSum / funcApplicable
        const met = checks.filter((c) => c.ok === true).map((c) => c.label)
        const missed = checks.filter((c) => c.ok === false).map((c) => `${c.label} (you want ${c.want})`)
        add(
          'Functionality',
          weights.functionality,
          value,
          met.length ? `Has what you need: ${met.join(', ').toLowerCase()}.` : '',
          missed.length ? `Missing: ${missed.join('; ')}.` : '',
          '',
        )
      }
    }
  }

  // --- Quality / durability ---
  const prefDurable = keyValue(preferences, 'quality.durability')
  if (prefDurable === true) {
    const durability = product.attributes.durability
    if (durability != null) {
      const value = durability === 'heavy-duty' ? 1 : durability === 'reinforced' ? 0.8 : 0.3
      add(
        'Quality',
        weights.quality,
        value,
        `${durability} construction meets your durability preference.`,
        'Standard durability may not meet your expectations.',
        '',
      )
    } else {
      add('Quality', weights.quality, -1, '', '', 'Durability information is unavailable.')
    }
  } else {
    add('Quality', weights.quality, -1, '', '', 'No durability preference set.')
  }

  const score = applicable > 0 ? Math.round((weightedSum / applicable) * 100) : 0
  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0)
  const coverage = totalWeight > 0 ? Math.min(1, applicable / totalWeight) : 0

  return {
    score,
    factors,
    matches: factors.filter((f) => f.status === 'match' && f.detail).map((f) => f.detail),
    mismatches: factors.filter((f) => f.status === 'mismatch' && f.detail).map((f) => f.detail),
    unknowns: factors.filter((f) => f.status === 'unknown' && f.detail).map((f) => f.detail),
    coverage,
  }
}

export interface RecommendationSet {
  bestMatch: Product | null
  bestValue: Product | null
  worthExploring: Product | null
}

export function recommend(products: Product[], preferences: Preference[]): RecommendationSet {
  const scored = products
    .map((p) => ({ product: p, result: matchProduct(p, preferences) }))
    .sort((a, b) => b.result.score - a.result.score)
  const second = scored[1] ?? null
  return {
    bestMatch: scored[0]?.product ?? null,
    bestValue: pickBestValue(products, preferences),
    worthExploring: second?.product ?? null,
  }
}

function pickBestValue(products: Product[], preferences: Preference[]): Product | null {
  if (products.length === 0) return null
  let best: { product: Product; value: number } | null = null
  for (const product of products) {
    const { score } = matchProduct(product, preferences)
    const value = score / Math.max(product.price, 1)
    if (!best || value > best.value) best = { product, value }
  }
  return best?.product ?? null
}
