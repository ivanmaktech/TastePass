-- ============================================================
-- TastePass — seed.sql
-- 12 realistic backpack products (6 per marketplace), MYR pricing.
-- Demo design notes:
--   * Ultralight minimalist bags (380–520 g) and heavy/bulky
--     multi-compartment bags (1150–1450 g) exist in BOTH marketplaces
--     so the demo "prefer lightweight, no bulky" preference visibly
--     shifts scores in Marketplace A AND Marketplace B.
--   * 3 products have durability_rating = NULL and 1 has
--     weight_grams = NULL to exercise honest unknown-attribute handling.
-- Fixed UUIDs so tests and the extension can reference products deterministically.
-- ============================================================

-- ---------- MARKETPLACE A (6 products) ----------

-- A1: ultralight minimalist (light demo winner in A)
insert into public.products
  (id, marketplace, title, brand, price, style, colour, size, weight_grams, material, capacity_liters, durability_rating, features, intended_usage)
values
  ('a1000000-0000-4000-8000-000000000001', 'Marketplace A',
   'AeroLite Minimal Daypack 18L', 'Skyform', 129.00,
   'Minimalist', 'Cream', 'Medium', 420, 'Ripstop Nylon', 18.0, NULL,
   '["Laptop sleeve","Water-resistant zipper","Foldable"]'::jsonb,
   'Daily commute, light travel'),
  ('a1000000-0000-4000-8000-000000000002', 'Marketplace A',
   'TrailMax Pro Trekker 45L', 'RidgeGear', 289.00,
   'Sporty', 'Bright', 'Large', 1420, 'Ballistic Polyester', 45.0, 'High',
   '["Rain cover","Hydration compatible","6 compartments","Reinforced straps"]'::jsonb,
   'Multi-day hiking, expedition'),
  ('a1000000-0000-4000-8000-000000000003', 'Marketplace A',
   'Urban Classic Slim Briefpack', 'Monoline', 159.00,
   'Professional', 'Black', 'Medium', 980, 'PU Leather', 22.0, 'Medium',
   '["Padded laptop bay","Document organiser","Trolley strap"]'::jsonb,
   'Office, business travel'),
  ('a1000000-0000-4000-8000-000000000004', 'Marketplace A',
   'FeatherWing Ultralight 20L', 'Skyform', 149.00,
   'Minimalist', 'Pastel', 'Medium', 380, 'Silnylon', 20.0, NULL,
   '["Ultra-light frame","Packable into pouch","Water-repellent"]'::jsonb,
   'Day trips, ultralight travel'),
  ('a1000000-0000-4000-8000-000000000005', 'Marketplace A',
   'CampMaster Heavy Hauler 40L', 'RidgeGear', 219.00,
   'Casual', 'Neutral', 'Large', 1150, 'Cordura Fabric', 40.0, 'High',
   '["Compression straps","Sleeping bag compartment","Weather flap"]'::jsonb,
   'Camping, extended outdoor use'),
  ('a1000000-0000-4000-8000-000000000006', 'Marketplace A',
   'Campus Colour Pop 25L', 'Bloom & Co', 69.00,
   'Trendy', 'Pastel', 'Small', 750, 'Canvas', 25.0, 'Low',
   '["Front pocket","Key clip","Bottle mesh"]'::jsonb,
   'School, casual outings');

-- ---------- MARKETPLACE B (6 products) ----------

-- B1: ultralight minimalist (light demo winner in B)
insert into public.products
  (id, marketplace, title, brand, price, style, colour, size, weight_grams, material, capacity_liters, durability_rating, features, intended_usage)
values
  ('b2000000-0000-4000-8000-000000000001', 'Marketplace B',
   'Zephyr Feather Pack 16L', 'Skyform', 139.00,
   'Minimalist', 'Cream', 'Small', 460, 'Ripstop Nylon', 16.0, 'Medium',
   '["Minimal single-pocket design","Hidden zip","Water-resistant shell"]'::jsonb,
   'Everyday carry, light errands'),
  ('b2000000-0000-4000-8000-000000000002', 'Marketplace B',
   'EverTrek Expedition 50L', 'RidgeGear', 329.00,
   'Sporty', 'Bright', 'Large', 1380, 'Ballistic Nylon', 50.0, 'High',
   '["Adjustable frame","Load lifters","Rain cover","8 compartments"]'::jsonb,
   'Expedition, long treks'),
  ('b2000000-0000-4000-8000-000000000003', 'Marketplace B',
   'Metro Executive Compact', 'Monoline', 179.00,
   'Professional', 'Black', 'Medium', 920, 'Coated Canvas', 21.0, 'Medium',
   '["Laptop compartment","Card slots","Water bottle pocket"]'::jsonb,
   'Work, meetings'),
  ('b2000000-0000-4000-8000-000000000004', 'Marketplace B',
   'CloudStep Lite Traveler 22L', 'Skyform', 159.00,
   'Minimalist', 'Pastel', 'Medium', 520, 'Silnylon', 22.0, NULL,
   '["Feather-light harness","Packable","Quick-access pocket"]'::jsonb,
   'Travel, day tours'),
  ('b2000000-0000-4000-8000-000000000005', 'Marketplace B',
   'SummitBulk Cargo Pack 35L', 'RidgeGear', 249.00,
   'Casual', 'Neutral', 'Large', 1250, 'Cordura Fabric', 35.0, 'High',
   '["Multi-compartment","Gear loops","Padded back panel","Strap system"]'::jsonb,
   'Outdoor gear hauling, field work'),
  -- B6: weight unknown — must be excluded from scoring, never counted as a match
  ('b2000000-0000-4000-8000-000000000006', 'Marketplace B',
   'Coastline Weekender 28L', 'Bloom & Co', 99.00,
   'Trendy', 'Pastel', 'Medium', NULL, 'Recycled Canvas', 28.0, NULL,
   '["Wide mouth opening","Interior organiser","Water bottle pocket"]'::jsonb,
   'Weekend trips, casual use');
