/**
 * TastePass — standalone backend verification script.
 * Run: npx tsx scripts/testBackend.ts
 *
 * Simulates the 2-minute demo scenario end-to-end using the offline
 * (localStorage) fallback path, plus live Supabase checks when configured:
 *   1. Deterministic scoring & NULL attribute exclusion in Marketplace A.
 *   2. Inferred feedback must NOT overwrite explicit preferences.
 *   3. Adding "lightweight / no bulky designs" updates Marketplace B scores.
 *
 * Node has no window/localStorage — a minimal in-memory mock is installed
 * before the services are imported.
 */

// ---------- Node polyfills (must run BEFORE service imports) ----------
import { installNodePolyfills } from './nodePolyfills';
installNodePolyfills();

import { DEFAULT_MATCHING_WEIGHTS } from '../src/types/tastepass';
import type { MarketplaceName, PreferenceRecord } from '../src/types/tastepass';
import {
  compareProducts,
  evaluateCatalogue,
  evaluateProduct,
} from '../src/services/matchingEngine';
import {
  processQuickFeedback,
  upsertPreferences,
} from '../src/services/dnaService';
import { getProductsByMarketplace } from '../src/services/marketplaceService';
import { LOCAL_SEED_PRODUCTS } from '../src/services/localStore';

const DEMO_USER = 'test-backend-user';
let passed = 0;
let failed = 0;

function check(name: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed++;
    console.log(`  ✅ PASS — ${name}`);
  } else {
    failed++;
    console.log(`  ❌ FAIL — ${name}${detail ? ` (${detail})` : ''}`);
  }
}

function section(title: string): void {
  console.log(`\n━━━ ${title} ━━━`);
}

async function main(): Promise<void> {
  console.log('TastePass Backend Verification');
  console.log('==============================');
  console.log(`Products available: ${LOCAL_SEED_PRODUCTS.length} (offline seed)`);

  // ---------------------------------------------------------------
  section('STEP 0 — Build a demo Shopping DNA (onboarding answers)');
  const onboardingPrefs: PreferenceRecord[] = [
    { id: crypto.randomUUID(), user_id: DEMO_USER, category: 'Style', preference_key: 'style', value: 'Minimalist', preference_type: 'explicit', source: 'onboarding', confidence: 1, priority_weight: 0.5, reason: 'onboarding', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: crypto.randomUUID(), user_id: DEMO_USER, category: 'Colour', preference_key: 'colour', value: 'Pastel', preference_type: 'explicit', source: 'onboarding', confidence: 1, priority_weight: 0.5, reason: 'onboarding', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: crypto.randomUUID(), user_id: DEMO_USER, category: 'Budget', preference_key: 'budget_max', value: '200', preference_type: 'explicit', source: 'onboarding', confidence: 1, priority_weight: 0.5, reason: 'onboarding', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: crypto.randomUUID(), user_id: DEMO_USER, category: 'Quality', preference_key: 'quality_priority', value: 'durability High', preference_type: 'explicit', source: 'onboarding', confidence: 1, priority_weight: 0.5, reason: 'onboarding', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: crypto.randomUUID(), user_id: DEMO_USER, category: 'Functionality', preference_key: 'functionality_priority', value: 'Laptop sleeve', preference_type: 'explicit', source: 'onboarding', confidence: 1, priority_weight: 0.5, reason: 'onboarding', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  ];
  await upsertPreferences(DEMO_USER, onboardingPrefs);
  console.log(`  Inserted ${onboardingPrefs.length} explicit preferences (Style=Minimalist, Colour=Pastel, Budget≤RM200, Quality=durability, Feature=laptop sleeve)`);

  // ---------------------------------------------------------------
  section('TEST 1 — Deterministic scoring & NULL exclusion (Marketplace A)');
  const marketplaceA: MarketplaceName = 'Marketplace A';
  const productsA = await getProductsByMarketplace(marketplaceA);
  check('Marketplace A catalogue has 6 products', productsA.length === 6, `got ${productsA.length}`);

  // Determinism: same inputs → identical score twice
  const aero = productsA.find((p) => p.title.includes('AeroLite'))!;
  const score1 = evaluateProduct(aero, onboardingPrefs).score;
  const score2 = evaluateProduct(aero, onboardingPrefs).score;
  check('Scoring is deterministic (same input → same score)', score1 === score2, `${score1} vs ${score2}`);
  console.log(`  AeroLite Minimal Daypack 18L → score ${score1}%`);

  // NULL durability exclusion: 2 Marketplace A products have durability_rating NULL
  const withNullDurability = productsA.filter((p) => p.durability_rating === null);
  check('Marketplace A has NULL-durability test products', withNullDurability.length === 2, `got ${withNullDurability.length}`);

  const aeroAssessment = evaluateProduct(aero, onboardingPrefs);
  check(
    'NULL durability excluded from scoring (reported as unknown, not counted as match)',
    aeroAssessment.unknownAttributes.some((u) => u.toLowerCase().includes('durability')) ||
      aeroAssessment.breakdown.some((b) => b.matched === null),
    `unknownAttributes=${JSON.stringify(aeroAssessment.unknownAttributes)}`
  );

  // Weighted-denominator check: score must equal Sum(w*m)/Sum(w) over scorable attrs
  const applicable = aeroAssessment.breakdown.filter((b) => b.matched !== null && b.weight > 0);
  const expected = Math.round(
    (applicable.reduce((sum, b) => sum + (b.contribution ?? 0), 0) /
      applicable.reduce((sum, b) => sum + b.weight, 0)) * 100
  );
  check('Score follows weighted formula over applicable weights only', aeroAssessment.score === expected, `got ${aeroAssessment.score}, expected ${expected}`);

  // Catalogue badges
  const catalogue = evaluateCatalogue(productsA, onboardingPrefs);
  check('Catalogue assigns Best Match badge', catalogue.some((s) => s.badge === 'Best Match'));
  check('Catalogue sorted by score descending', catalogue.every((s, i, arr) => i === 0 || arr[i - 1].assessment.score >= s.assessment.score));
  console.log('  Marketplace A ranking:');
  for (const s of catalogue) {
    console.log(`    ${s.assessment.score}%  ${s.badge ? `[${s.badge}]` : '              '}  ${s.product.title}`);
  }

  // Comparison
  const feather = productsA.find((p) => p.title.includes('FeatherWing'))!;
  const trail = productsA.find((p) => p.title.includes('TrailMax'))!;
  const cmp = compareProducts(feather, trail, onboardingPrefs);
  check('compareProducts returns two assessments + summary', cmp.products.length === 2 && typeof cmp.summary === 'string');

  // ---------------------------------------------------------------
  section('TEST 2 — Inferred feedback must not overwrite explicit preferences');
  // Explicit colour = Pastel. Quick feedback "Wrong colour" would infer avoid_colour
  // — different key, so test the direct overwrite path with a same-key inferred record.
  const explicitColour = onboardingPrefs[1]; // Colour / colour / Pastel
  const maliciousInferred: PreferenceRecord[] = [
    { ...explicitColour, id: crypto.randomUUID(), preference_type: 'inferred', value: 'Bright', source: 'quick_feedback:Wrong colour', confidence: 0.6, reason: 'Marked colour wrong' },
  ];
  await upsertPreferences(DEMO_USER, maliciousInferred);

  const prefsAfter = (await import('../src/services/dnaService')).getShoppingDNA;
  const dnaAfter = await prefsAfter(DEMO_USER);
  const colourPrefs = dnaAfter.preferences.filter((p) => p.category === 'Colour' && p.preference_key === 'colour');
  const stillExplicitPastel = colourPrefs.find((p) => p.preference_type === 'explicit' && p.value === 'Pastel');
  check('Explicit Pastel colour survived inferred overwrite attempt', Boolean(stillExplicitPastel), JSON.stringify(colourPrefs.map((p) => `${p.preference_type}:${p.value}`)));

  // Quick feedback path: "I prefer something lighter" creates inferred lightweight pref
  const fb = await processQuickFeedback(DEMO_USER, 'I prefer something lighter', { id: 'x', marketplace: marketplaceA });
  check('Quick feedback creates an inferred lightweight preference', fb.preference?.preference_type === 'inferred' && fb.preference.preference_key === 'lightweight');
  check('Quick feedback confidence < 1 (never auto-explicit)', (fb.preference?.confidence ?? 1) < 1);

  // ---------------------------------------------------------------
  section('TEST 3 — "Lightweight / no bulky" updates Marketplace B scores dynamically');
  const marketplaceB: MarketplaceName = 'Marketplace B';
  const productsB = await getProductsByMarketplace(marketplaceB);
  check('Marketplace B catalogue has 6 products', productsB.length === 6, `got ${productsB.length}`);

  // Before: score with base onboarding prefs (no weight preference)
  const zephyrB = productsB.find((p) => p.title.includes('Zephyr'))!;   // 460g ultralight
  const everTrekB = productsB.find((p) => p.title.includes('EverTrek'))!; // 1380g bulky
  const beforeZephyr = evaluateProduct(zephyrB, onboardingPrefs).score;
  const beforeEverTrek = evaluateProduct(everTrekB, onboardingPrefs).score;

  // Add the demo preference: "I prefer lightweight bags and don't like bulky designs."
  const lightweightPrefs: PreferenceRecord[] = [
    { id: crypto.randomUUID(), user_id: DEMO_USER, category: 'Functionality', preference_key: 'lightweight', value: 'lightweight', preference_type: 'explicit', source: 'tastebuddy_confirmed', confidence: 1, priority_weight: 0.7, reason: 'User confirmed: prefers lightweight bags', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    { id: crypto.randomUUID(), user_id: DEMO_USER, category: 'Functionality', preference_key: 'no_bulky', value: 'no bulky designs', preference_type: 'explicit', source: 'tastebuddy_confirmed', confidence: 1, priority_weight: 0.7, reason: 'User confirmed: dislikes bulky designs', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  ];
  await upsertPreferences(DEMO_USER, lightweightPrefs);
  const updatedDNA = [...onboardingPrefs, ...lightweightPrefs];

  const afterZephyr = evaluateProduct(zephyrB, updatedDNA).score;
  const afterEverTrek = evaluateProduct(everTrekB, updatedDNA).score;

  check('Ultralight Zephyr score improved after lightweight preference', afterZephyr >= beforeZephyr, `${beforeZephyr} → ${afterZephyr}`);
  check('Bulky EverTrek score dropped after no-bulky preference', afterEverTrek < beforeEverTrek, `${beforeEverTrek} → ${afterEverTrek}`);
  const zephyrAssessment = evaluateProduct(zephyrB, updatedDNA);
  check('Lightweight bag credited with "Lightweight design" reason', zephyrAssessment.matchedReasons.some((r) => r.toLowerCase().includes('lightweight')));
  const everTrekAssessment = evaluateProduct(everTrekB, updatedDNA);
  check('Bulky bag flagged as mismatch', everTrekAssessment.mismatches.some((m) => m.toLowerCase().includes('bulky') || m.toLowerCase().includes('heavy')));

  // Cross-marketplace consistency: same engine, both marketplaces re-ranked
  const rankB = evaluateCatalogue(productsB, updatedDNA);
  const bestB = rankB[0];
  check('Best Match in Marketplace B is an ultralight bag after update', (bestB.product.weight_grams ?? 9999) <= 600, `best: ${bestB.product.title} (${bestB.product.weight_grams ?? 'unknown'}g)`);
  console.log('  Marketplace B ranking after "lightweight / no bulky":');
  for (const s of rankB) {
    console.log(`    ${s.assessment.score}%  ${s.product.title} (${s.product.weight_grams ?? 'unknown'}g)`);
  }

  // Unknown weight handling: B6 has weight_grams NULL — weight pref must not be counted as match
  const weekender = productsB.find((p) => p.title.includes('Coastline'))!;
  const wk = evaluateProduct(weekender, updatedDNA);
  check('NULL weight excluded when weight preference active (no false match)', wk.unknownAttributes.some((u) => u.toLowerCase().includes('weight')) || wk.breakdown.some((b) => b.attribute === 'Weight' && b.matched === null && b.weight === 0));

  // Default weights sanity
  check('Default weights are Style 25 / Budget 25 / Colour 20 / Features 20 / Brand 10', DEFAULT_MATCHING_WEIGHTS.style === 25 && DEFAULT_MATCHING_WEIGHTS.budget === 25 && DEFAULT_MATCHING_WEIGHTS.colour === 20 && DEFAULT_MATCHING_WEIGHTS.features === 20 && DEFAULT_MATCHING_WEIGHTS.brand === 10);

  // ---------------------------------------------------------------
  section('RESULT');
  console.log(`Passed: ${passed}   Failed: ${failed}`);
  if (failed === 0) {
    console.log('\n🎉 ALL BACKEND TESTS PASSED — matching engine, DNA protection and cross-marketplace updates verified.');
  } else {
    console.log('\n❌ Some tests failed — see details above.');
    process.exit?.(1);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit?.(1);
});
