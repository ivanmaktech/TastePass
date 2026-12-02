/**
 * TastePass — Deterministic Matching Engine.
 * Pure functions only. The AI (TasteBuddy/Gemini) may EXPLAIN results but must
 * never fabricate or alter the numerical score computed here.
 *
 * Formula: Score = Sum(Weight × Attribute Match) / Sum(Applicable Weights) × 100
 * Missing product attributes are excluded from the denominator and listed as
 * unknownAttributes — they are never counted as matches.
 */
import { DEFAULT_MATCHING_WEIGHTS } from '../types/tastepass';
import type {
  MatchAssessment,
  MatchingWeights,
  PreferenceRecord,
  Product,
  ProductComparison,
  ScoredProduct,
} from '../types/tastepass';

const clampScore = (n: number): number => Math.max(0, Math.min(100, Math.round(n)));

const isUnknown = (v: unknown): boolean =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

const norm = (v: string): string => v.trim().toLowerCase();

/** Find a preference record by loose key/value match within a category. */
function findPreference(
  preferences: PreferenceRecord[],
  category: string,
  keys: string[]
): PreferenceRecord | undefined {
  const keySet = keys.map(norm);
  return preferences.find(
    (p) =>
      p.category === category &&
      (keySet.includes(norm(p.preference_key)) ||
        keySet.some((k) => norm(p.value).includes(k) || k.includes(norm(p.value))))
  );
}

/** Positive match if the preference value aligns with the product value. */
function styleMatches(prefs: PreferenceRecord[], product: Product): boolean | null {
  const pref = findPreference(prefs, 'Style', ['style', 'preferred_style', 'design']);
  if (!pref || isUnknown(product.style)) return null;
  return norm(pref.value) === norm(product.style!);
}

function colourMatches(prefs: PreferenceRecord[], product: Product): boolean | null {
  const pref = findPreference(prefs, 'Colour', ['colour', 'color', 'preferred_colour']);
  if (!pref || isUnknown(product.colour)) return null;
  const want = norm(pref.value);
  const got = norm(product.colour!);
  if (want === got) return true;
  // Group-level matching: 'neutral' covers cream/beige/grey, 'pastel' covers soft tones.
  const groups: Record<string, string[]> = {
    neutral: ['cream', 'beige', 'grey', 'gray', 'taupe'],
    pastel: ['pink', 'lavender', 'mint', 'baby blue', 'soft'],
    bright: ['red', 'orange', 'yellow', 'neon'],
  };
  for (const [group, members] of Object.entries(groups)) {
    if ((want === group && members.includes(got)) || (got === group && members.includes(want))) {
      return true;
    }
  }
  return false;
}

function brandMatches(prefs: PreferenceRecord[], product: Product): boolean | null {
  const pref = findPreference(prefs, 'Shopping Behaviour', ['brand', 'preferred_brand']);
  if (!pref || isUnknown(product.brand)) return null;
  return norm(pref.value) === norm(product.brand);
}

function budgetMatches(prefs: PreferenceRecord[], product: Product): boolean | null {
  // Budget preference stored as e.g. key 'budget_max' value '200' or key 'budget_range' value '100-250'
  const maxPref = findPreference(prefs, 'Budget', ['budget_max', 'max_spend', 'maximum']);
  const rangePref = findPreference(prefs, 'Budget', ['budget_range', 'preferred_range']);
  const price = product.price;
  if (isUnknown(price) || price === null) return null;
  if (rangePref && rangePref.value.includes('-')) {
    const [min, max] = rangePref.value.split('-').map((n) => parseFloat(n));
    if (!isNaN(min) && !isNaN(max)) return price >= min && price <= max;
  }
  if (maxPref && maxPref.value !== null) {
    const max = parseFloat(maxPref.value);
    if (!isNaN(max)) return price <= max;
  }
  return null;
}

function featuresMatches(prefs: PreferenceRecord[], product: Product): boolean | null {
  // Matches Functionality/Quality/Shopping Behaviour preferences against product features, weight and durability.
  const productTags: string[] = [
    ...(Array.isArray(product.features) ? product.features : []),
    ...(product.weight_grams !== null ? [`weight ${product.weight_grams}g`] : []),
    ...(product.durability_rating ? [`durability ${product.durability_rating}`] : []),
    ...(product.capacity_liters !== null ? [`capacity ${product.capacity_liters}L`] : []),
  ];
  const normTags = productTags.map(norm);

  const relevant = prefs.filter((p) =>
    ['Functionality', 'Quality', 'Shopping Behaviour'].includes(p.category)
  );
  if (relevant.length === 0) return null;

  let checked = 0;
  let hits = 0;
  for (const pref of relevant) {
    // Weight-related preferences are scored by the dedicated weight rule below.
    if (['lightweight', 'bulky', 'compact', 'spacious'].includes(norm(pref.preference_key))) continue;
    const terms = [norm(pref.preference_key), norm(pref.value ?? '')].filter(Boolean);
    checked++;
    if (terms.some((t) => normTags.some((tag) => tag.includes(t) || t.includes(tag)))) hits++;
  }
  if (checked === 0) return null;
  return hits / checked >= 0.5;
}

/** Whether the user has expressed any weight-related preference at all. */
function weightPrefExists(prefs: PreferenceRecord[]): boolean {
  return prefs.some((p) =>
    ['lightweight', 'no_bulky', 'not_bulky', 'bulky', 'compact'].includes(norm(p.preference_key)) ||
    ['lightweight', 'bulky'].some((t) => norm(p.value).includes(t))
  );
}

/**
 * Weight rules: lightweight/no-bulky preferences reward ≤600 g and flag ≥1000 g.
 * Returns { matched, mismatch } — nulls mean weight unknown (excluded from scoring).
 */
function weightRule(
  prefs: PreferenceRecord[],
  product: Product
): { matched: boolean | null; mismatch: boolean | null } {
  const likesLight = prefs.some(
    (p) =>
      norm(p.preference_key) === 'lightweight' ||
      norm(p.value) === 'lightweight' ||
      norm(p.preference_key) === 'no_bulky' ||
      norm(p.value).includes('lightweight')
  );
  const dislikesBulky = prefs.some(
    (p) =>
      norm(p.preference_key) === 'no_bulky' ||
      norm(p.preference_key) === 'not_bulky' ||
      norm(p.value).includes('bulky') ||
      norm(p.value).includes('no bulky')
  );
  if (!likesLight && !dislikesBulky) return { matched: null, mismatch: null };
  if (isUnknown(product.weight_grams)) return { matched: null, mismatch: null };
  const g = product.weight_grams as number;
  return {
    matched: likesLight ? g <= 600 : null,
    mismatch: g >= 1000, // heavy/bulky bag always flagged when a weight preference exists
  };
}

/**
 * Core deterministic evaluation. Unknown attributes are excluded from the
 * applicable-weight denominator and reported in unknownAttributes.
 */
export function evaluateProduct(
  product: Product,
  preferences: PreferenceRecord[],
  customWeights?: Partial<MatchingWeights>
): MatchAssessment {
  const weights: MatchingWeights = { ...DEFAULT_MATCHING_WEIGHTS, ...customWeights };

  const weight = weightRule(preferences, product);
  const style = styleMatches(preferences, product);
  const colour = colourMatches(preferences, product);
  const budget = budgetMatches(preferences, product);
  const features = featuresMatches(preferences, product);
  const brand = brandMatches(preferences, product);

  const breakdown: MatchAssessment['breakdown'] = [];
  const unknownAttributes: string[] = [];
  const matchedReasons: string[] = [];
  const mismatches: string[] = [];

  let weightedSum = 0;
  let applicableWeights = 0;
  let scorableCount = 0;
  let hitCount = 0;

  const record = (
    attribute: string,
    weightValue: number,
    matched: boolean | null,
    detail?: string
  ) => {
    if (matched === null) {
      breakdown.push({ attribute, weight: weightValue, matched: null, contribution: null, note: 'Unknown attribute — excluded from score' });
      unknownAttributes.push(attribute);
      return;
    }
    scorableCount++;
    applicableWeights += weightValue;
    const contribution = matched ? weightValue : 0;
    weightedSum += contribution;
    if (matched) hitCount++;
    breakdown.push({ attribute, weight: weightValue, matched, contribution });
    if (matched && detail) matchedReasons.push(detail);
    if (!matched && detail) mismatches.push(detail);
  };

  // Style / Colour / Brand
  record('Style', weights.style, style, style === true ? `Minimalist/style preference: ${product.style} design` : undefined);
  if (style === false) mismatches.push(`Style is ${product.style}, which differs from your preferred style`);
  record('Colour', weights.colour, colour, colour === true ? `Colour preference: ${product.colour}` : undefined);
  if (colour === false) mismatches.push(`Colour is ${product.colour}, which differs from your preferred colour`);

  // Budget
  record('Budget', weights.budget, budget, budget === true ? `Within your preferred budget (RM ${product.price})` : undefined);
  if (budget === false) mismatches.push(`Price RM ${product.price} is outside your preferred budget`);

  // Features (functionality/quality preferences vs actual product attributes)
  record('Features', weights.features, features, features === true ? 'Features match your functionality and quality priorities' : undefined);

  // Brand
  record('Brand', weights.brand, brand, brand === true ? `Preferred brand: ${product.brand}` : undefined);

  // Weight rule (lightweight / no bulky) — acts as a bonus penalty adjustment
  if (weight.matched !== null || weight.mismatch !== null) {
    const weightAttr = 'Weight';
    if (weight.mismatch) {
      mismatches.push(`Heavy design (${product.weight_grams}g) — you prefer lighter bags and dislike bulky designs`);
    } else if (weight.matched) {
      matchedReasons.push(`Lightweight design (${product.weight_grams}g)`);
    }
    breakdown.push({
      attribute: weightAttr,
      weight: 0,
      matched: weight.matched === true ? true : weight.mismatch ? false : null,
      contribution: 0,
      note: weight.mismatch ? 'Weight preference penalty applied' : 'Weight preference satisfied',
    });
    if (weight.mismatch) {
      // Apply a proportional penalty from the Features bucket weight (max 15 points off final score).
      weightedSum = Math.max(0, weightedSum - Math.min(15, weights.features * 0.6));
    }
  } else if ((weight.matched === null && weight.mismatch === null) && weightRule(preferences, product).matched === null && weightRule(preferences, product).mismatch === null && weightPrefExists(preferences)) {
    // User has a weight preference but this product's weight is unknown —
    // report it honestly as excluded rather than silently ignored.
    breakdown.push({ attribute: 'Weight', weight: 0, matched: null, contribution: 0, note: 'Unknown weight — excluded from score' });
    unknownAttributes.push('Weight');
  }

  // If the user has NO preferences at all, applicableWeights is 0 → neutral 50 score, honest coverage 0.
  const score = applicableWeights > 0 ? clampScore((weightedSum / applicableWeights) * 100) : 50;
  const informationCoverage = scorableCount > 0 ? Math.round((scorableCount / 6) * 100) : 0;

  return {
    productId: product.id,
    score,
    informationCoverage,
    matchedReasons,
    mismatches,
    unknownAttributes,
    breakdown,
  };
}

/**
 * Score a full catalogue and assign recommendation badges based on real data:
 * - 'Best Match': highest score
 * - 'Best Value': best price-per-score ratio (deterministic, from actual price & score)
 * - 'Worth Exploring': remaining products scoring ≥ 60
 */
export function evaluateCatalogue(
  products: Product[],
  preferences: PreferenceRecord[],
  customWeights?: Partial<MatchingWeights>
): ScoredProduct[] {
  const scored: ScoredProduct[] = products.map((product) => ({
    product,
    assessment: evaluateProduct(product, preferences, customWeights),
  }));

  if (scored.length === 0) return [];

  const byScore = [...scored].sort((a, b) => b.assessment.score - a.assessment.score);
  const bestMatch = byScore[0];
  bestMatch.badge = 'Best Match';

  // Best value: highest score per RM100 spent, among products with price > 0
  const valueCandidates = scored.filter((s) => s.product.price > 0 && s.product.price < bestMatch.product.price);
  if (valueCandidates.length > 0) {
    const bestValue = [...valueCandidates].sort(
      (a, b) => b.assessment.score / b.product.price - a.assessment.score / a.product.price
    )[0];
    if (!bestValue.badge) bestValue.badge = 'Best Value';
  }

  for (const s of byScore.slice(1)) {
    if (!s.badge && s.assessment.score >= 60) s.badge = 'Worth Exploring';
  }

  return byScore;
}

/** Compare two products side by side against the same Shopping DNA. */
export function compareProducts(
  productA: Product,
  productB: Product,
  preferences: PreferenceRecord[],
  customWeights?: Partial<MatchingWeights>
): ProductComparison {
  const a = { product: productA, assessment: evaluateProduct(productA, preferences, customWeights) };
  const b = { product: productB, assessment: evaluateProduct(productB, preferences, customWeights) };
  const diff = a.assessment.score - b.assessment.score;
  const summary =
    diff === 0
      ? 'Both products score equally against your Shopping DNA.'
      : `${(diff > 0 ? a : b).product.title} scores ${Math.abs(diff)} points higher for your preferences.`;
  return { products: [a, b], summary };
}
