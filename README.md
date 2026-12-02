# TastePass 🧬

**Learn once. Shop anywhere.** An AI-powered personalised shopping platform — a fantasy-themed web app where you build a persistent Shopping DNA profile and use it to evaluate backpacks across two demonstration marketplaces, with TasteBuddy 🤖 as your shopping companion.

## Features

- **Five themed worlds**: Home Island, DNA Sanctuary, Marketplace Realm, Discovery Garden, Insight Observatory — glassmorphism UI over an animated pastel universe (Framer Motion).
- **Shopping DNA**: a ~1-minute visual onboarding quiz, full preference management (edit, priority weights, delete, reset), explicit vs inferred preferences with confidence.
- **Deterministic matching engine**: `Score = Σ(weight × attributeMatch) / Σ(applicable weights) × 100`. Missing product attributes are excluded from the denominator and surfaced as "unknown" — never treated as matches. Weights scale with your priority sliders.
- **Two marketplaces, one DNA**: Aurora Market and Nova Bazaar have distinct catalogues (14 seeded backpacks) sharing the same profile and engine — feedback in one instantly recalculates scores in the other.
- **TasteBuddy chat**: context-aware companion grounded strictly in your stored DNA and real product attributes. Distinguishes temporary shopping intent from permanent preferences and asks before saving.
- **Preference learning**: quick feedback buttons (too expensive, too bulky, wrong colour…) create candidate preferences with confidence + reason; you confirm or reject. Learned preferences bloom in the Discovery Garden.
- **Insight Observatory**: all analytics computed from actual stored data only.
- Product comparison, saved products, activity log, localStorage persistence, reduced-motion support, keyboard accessible.

## Stack

React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · React Router. Frontend-only: the service layer (`src/services/store.ts`) is localStorage-backed with signatures matching the PRD's Supabase model, ready to swap for a real backend.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
```
