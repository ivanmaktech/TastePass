// Standalone E2E script — run with `npx tsx scripts/testIlmuE2E.ts` (not part of the app build).
// Set ILMU_API_KEY in .env or edit the line below before running.
const apiKey = process.env.ILMU_API_KEY ?? 'sk-784add1b62f6cce2b14611851aad7394dea8381ad5a25ecd';
process.env.ILMU_API_KEY = apiKey;
export {};
const mod = await import('../api/tastebuddy.js');
const handler = mod.default;
const product = {
  id: 'a1', title: 'AeroLite Minimal Daypack 18L', brand: 'Skyform', price: 129,
  style: 'Minimalist', colour: 'Cream', weight_grams: 420, material: 'Ripstop Nylon',
  durability_rating: null, capacity_liters: 18, features: ['Laptop sleeve', 'Water-resistant zipper'],
  unknownAttributes: ['Durability'], matchScore: 75, matchedReasons: ['Within budget'], mismatches: [],
};
const req = new Request('http://localhost/api/tastebuddy', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message: 'I always prefer lightweight backpacks. Is this product good for a 3-day trip?',
    userId: 'test-user',
    shoppingDNA: { userId: 'test-user', preferences: [], explicitPreferences: [], inferredPreferences: [], shoppingPersonality: null, completeness: 0 },
    currentProduct: product,
    marketplace: 'Marketplace A',
  }),
});
const res = await handler(req);
console.log('status:', res.status);
console.log(JSON.stringify(await res.json(), null, 2));
