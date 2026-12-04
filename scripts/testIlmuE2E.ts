// Standalone E2E script — run with `npx tsx scripts/testIlmuE2E.ts` (not part of the app build).
// Requires ILMU_API_KEY: put it in .env and run with `npx tsx --env-file=.env scripts/testIlmuE2E.ts`,
// or set it in your shell first (export ILMU_API_KEY=sk-...).
if (!process.env.ILMU_API_KEY) {
  console.error('ILMU_API_KEY is not set. Run: npx tsx --env-file=.env scripts/testIlmuE2E.ts');
  process.exit?.(1);
}
export {};
const mod = await import('../api/tastebuddy.js');
const handler = mod.default;
const product = {
  id: 'a1', title: 'AeroLite Minimal Daypack 18L', brand: 'Skyform', price: 129,
  style: 'Minimalist', colour: 'Cream', weight_grams: 420, material: 'Ripstop Nylon',
  durability_rating: null, capacity_liters: 18, features: ['Laptop sleeve', 'Water-resistant zipper'],
  unknownAttributes: ['Durability'], matchScore: 75, matchedReasons: ['Within budget'], mismatches: [],
};
const payload = {
  message: 'I always prefer lightweight backpacks. Is this product good for a 3-day trip?',
  userId: 'test-user',
  shoppingDNA: { userId: 'test-user', preferences: [], explicitPreferences: [], inferredPreferences: [], shoppingPersonality: null, completeness: 0 },
  currentProduct: product,
  marketplace: 'Marketplace A',
};

// Collect the JSON payload the handler sends via res.status().json()
let captured: unknown = null;
let capturedStatus = 0;
const res = {
  setHeader: () => {},
  status(code: number) {
    capturedStatus = code;
    return {
      json: (payload: unknown) => {
        captured = payload;
      },
      end: () => {},
    };
  },
};

await handler(
  { method: 'POST', body: JSON.stringify(payload), headers: { 'content-type': 'application/json' } },
  res,
);

console.log('status:', capturedStatus);
console.log(JSON.stringify(captured, null, 2));
