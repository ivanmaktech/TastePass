/**
 * TastePass — local offline store.
 * Used when Supabase env vars are missing so teammates can develop offline.
 * Seeds the 12 demo backpacks from supabase/seed.sql (kept in sync).
 */
import type { MarketplaceName, PreferenceRecord, Product } from '../types/tastepass';

const PREFS_KEY = 'tastepass_local_preferences';
const EVENTS_KEY = 'tastepass_local_events';
const PRODUCTS_KEY = 'tastepass_local_products';

export const LOCAL_SEED_PRODUCTS: Product[] = [
  // ---------- Marketplace A ----------
  { id: 'a1000000-0000-4000-8000-000000000001', marketplace: 'Marketplace A', title: 'AeroLite Minimal Daypack 18L', brand: 'Skyform', price: 129.00, currency: 'MYR', style: 'Minimalist', colour: 'Cream', size: 'Medium', weight_grams: 420, material: 'Ripstop Nylon', capacity_liters: 18.0, durability_rating: null, features: ['Laptop sleeve', 'Water-resistant zipper', 'Foldable'], intended_usage: 'Daily commute, light travel', image_url: null, created_at: '' },
  { id: 'a1000000-0000-4000-8000-000000000002', marketplace: 'Marketplace A', title: 'TrailMax Pro Trekker 45L', brand: 'RidgeGear', price: 289.00, currency: 'MYR', style: 'Sporty', colour: 'Bright', size: 'Large', weight_grams: 1420, material: 'Ballistic Polyester', capacity_liters: 45.0, durability_rating: 'High', features: ['Rain cover', 'Hydration compatible', '6 compartments', 'Reinforced straps'], intended_usage: 'Multi-day hiking, expedition', image_url: null, created_at: '' },
  { id: 'a1000000-0000-4000-8000-000000000003', marketplace: 'Marketplace A', title: 'Urban Classic Slim Briefpack', brand: 'Monoline', price: 159.00, currency: 'MYR', style: 'Professional', colour: 'Black', size: 'Medium', weight_grams: 980, material: 'PU Leather', capacity_liters: 22.0, durability_rating: 'Medium', features: ['Padded laptop bay', 'Document organiser', 'Trolley strap'], intended_usage: 'Office, business travel', image_url: null, created_at: '' },
  { id: 'a1000000-0000-4000-8000-000000000004', marketplace: 'Marketplace A', title: 'FeatherWing Ultralight 20L', brand: 'Skyform', price: 149.00, currency: 'MYR', style: 'Minimalist', colour: 'Pastel', size: 'Medium', weight_grams: 380, material: 'Silnylon', capacity_liters: 20.0, durability_rating: null, features: ['Ultra-light frame', 'Packable into pouch', 'Water-repellent'], intended_usage: 'Day trips, ultralight travel', image_url: null, created_at: '' },
  { id: 'a1000000-0000-4000-8000-000000000005', marketplace: 'Marketplace A', title: 'CampMaster Heavy Hauler 40L', brand: 'RidgeGear', price: 219.00, currency: 'MYR', style: 'Casual', colour: 'Neutral', size: 'Large', weight_grams: 1150, material: 'Cordura Fabric', capacity_liters: 40.0, durability_rating: 'High', features: ['Compression straps', 'Sleeping bag compartment', 'Weather flap'], intended_usage: 'Camping, extended outdoor use', image_url: null, created_at: '' },
  { id: 'a1000000-0000-4000-8000-000000000006', marketplace: 'Marketplace A', title: 'Campus Colour Pop 25L', brand: 'Bloom & Co', price: 69.00, currency: 'MYR', style: 'Trendy', colour: 'Pastel', size: 'Small', weight_grams: 750, material: 'Canvas', capacity_liters: 25.0, durability_rating: 'Low', features: ['Front pocket', 'Key clip', 'Bottle mesh'], intended_usage: 'School, casual outings', image_url: null, created_at: '' },
  // ---------- Marketplace B ----------
  { id: 'b2000000-0000-4000-8000-000000000001', marketplace: 'Marketplace B', title: 'Zephyr Feather Pack 16L', brand: 'Skyform', price: 139.00, currency: 'MYR', style: 'Minimalist', colour: 'Cream', size: 'Small', weight_grams: 460, material: 'Ripstop Nylon', capacity_liters: 16.0, durability_rating: 'Medium', features: ['Minimal single-pocket design', 'Hidden zip', 'Water-resistant shell'], intended_usage: 'Everyday carry, light errands', image_url: null, created_at: '' },
  { id: 'b2000000-0000-4000-8000-000000000002', marketplace: 'Marketplace B', title: 'EverTrek Expedition 50L', brand: 'RidgeGear', price: 329.00, currency: 'MYR', style: 'Sporty', colour: 'Bright', size: 'Large', weight_grams: 1380, material: 'Ballistic Nylon', capacity_liters: 50.0, durability_rating: 'High', features: ['Adjustable frame', 'Load lifters', 'Rain cover', '8 compartments'], intended_usage: 'Expedition, long treks', image_url: null, created_at: '' },
  { id: 'b2000000-0000-4000-8000-000000000003', marketplace: 'Marketplace B', title: 'Metro Executive Compact', brand: 'Monoline', price: 179.00, currency: 'MYR', style: 'Professional', colour: 'Black', size: 'Medium', weight_grams: 920, material: 'Coated Canvas', capacity_liters: 21.0, durability_rating: 'Medium', features: ['Laptop compartment', 'Card slots', 'Water bottle pocket'], intended_usage: 'Work, meetings', image_url: null, created_at: '' },
  { id: 'b2000000-0000-4000-8000-000000000004', marketplace: 'Marketplace B', title: 'CloudStep Lite Traveler 22L', brand: 'Skyform', price: 159.00, currency: 'MYR', style: 'Minimalist', colour: 'Pastel', size: 'Medium', weight_grams: 520, material: 'Silnylon', capacity_liters: 22.0, durability_rating: null, features: ['Feather-light harness', 'Packable', 'Quick-access pocket'], intended_usage: 'Travel, day tours', image_url: null, created_at: '' },
  { id: 'b2000000-0000-4000-8000-000000000005', marketplace: 'Marketplace B', title: 'SummitBulk Cargo Pack 35L', brand: 'RidgeGear', price: 249.00, currency: 'MYR', style: 'Casual', colour: 'Neutral', size: 'Large', weight_grams: 1250, material: 'Cordura Fabric', capacity_liters: 35.0, durability_rating: 'High', features: ['Multi-compartment', 'Gear loops', 'Padded back panel', 'Strap system'], intended_usage: 'Outdoor gear hauling, field work', image_url: null, created_at: '' },
  { id: 'b2000000-0000-4000-8000-000000000006', marketplace: 'Marketplace B', title: 'Coastline Weekender 28L', brand: 'Bloom & Co', price: 99.00, currency: 'MYR', style: 'Trendy', colour: 'Pastel', size: 'Medium', weight_grams: null, material: 'Recycled Canvas', capacity_liters: 28.0, durability_rating: null, features: ['Wide mouth opening', 'Interior organiser', 'Water bottle pocket'], intended_usage: 'Weekend trips, casual use', image_url: null, created_at: '' },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function localGetProducts(): Product[] {
  return readJson(PRODUCTS_KEY, LOCAL_SEED_PRODUCTS);
}

export function localGetProductsByMarketplace(marketplace: MarketplaceName): Product[] {
  return localGetProducts().filter((p) => p.marketplace === marketplace);
}

export function localGetProductById(id: string): Product | null {
  return localGetProducts().find((p) => p.id === id) ?? null;
}

export function localSaveProduct(product: Product): void {
  const all = localGetProducts();
  const idx = all.findIndex((p) => p.id === product.id);
  if (idx >= 0) all[idx] = product;
  else all.push(product);
  writeJson(PRODUCTS_KEY, all);
}

export function localGetPreferences(userId: string): PreferenceRecord[] {
  const all = readJson<Record<string, PreferenceRecord[]>>(PREFS_KEY, {});
  return all[userId] ?? [];
}

export function localSetPreferences(userId: string, prefs: PreferenceRecord[]): void {
  const all = readJson<Record<string, PreferenceRecord[]>>(PREFS_KEY, {});
  all[userId] = prefs;
  writeJson(PREFS_KEY, all);
}

export interface LocalEventRecord {
  id: string;
  user_id: string;
  product_id: string | null;
  marketplace: MarketplaceName | null;
  event_type: 'view' | 'save' | 'feedback' | 'compare';
  feedback_tag: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export function localGetEvents(userId: string): LocalEventRecord[] {
  const all = readJson<Record<string, LocalEventRecord[]>>(EVENTS_KEY, {});
  return all[userId] ?? [];
}

export function localAppendEvent(event: LocalEventRecord): void {
  const all = readJson<Record<string, LocalEventRecord[]>>(EVENTS_KEY, {});
  if (!all[event.user_id]) all[event.user_id] = [];
  all[event.user_id].push(event);
  writeJson(EVENTS_KEY, all);
}
