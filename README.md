<div align="center">

# 🧬 TastePass

### Learn once. Shop anywhere.

**An AI-powered personalised shopping platform** — a fantasy-themed 3D web app where you build a persistent **Shopping DNA** profile and use it to evaluate backpacks across two demonstration marketplaces, with **TasteBuddy 🤖** as your shopping companion.

[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-a855f7?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06b6d4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-11-black?logo=framer&logoColor=white)](https://motion.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white)](https://supabase.com)

<img src="docs/screenshots/home-island.png" alt="TastePass Home Island — 3D miniature Kuala Lumpur with Petronas Twin Towers, KLCC Park and monorail" width="800">

</div>

---

## ✨ What is TastePass?

TastePass is a fantasy-themed shopping universe — a miniature Kuala Lumpur rendered in 3D with five themed islands. Instead of repeating your preferences to every app, you build **one persistent Shopping DNA profile** that follows you across marketplaces and powers an AI shopping companion.

## 🌏 The Five Islands

| Island | What you do there |
|---|---|
| 🏝️ **Home Island** | The hub — a miniature KL with Petronas Twin Towers, KLCC Park, Lake Symphony and a monorail ring |
| 💎 **DNA Sanctuary** | Take the onboarding quiz and manage your Shopping DNA preferences |
| 🏬 **Marketplace Realm** | Browse two marketplaces with match scores personalised to your DNA |
| 🌸 **Discovery Garden** | Learned preferences bloom as a garden — confirm or reject them |
| 🔭 **Insight Observatory** | Analytics computed strictly from your stored activity |

## 🧬 Shopping DNA

- **~1-minute visual onboarding quiz** — style, colours, budget, priorities
- **Full preference management** — edit, priority weights, delete, reset
- **Explicit vs inferred** — inferred preferences carry a confidence score + reason; you confirm or reject them. Explicit preferences can never be silently overwritten — enforced in the app **and** at the database level
- **Persistent** — stored per user in Supabase, restored on every visit

## 🧮 Deterministic Matching Engine

Every product is scored with a transparent, reproducible formula:

```
Score = Σ(weight × attributeMatch) / Σ(applicable weights) × 100
```

- Missing product attributes are **excluded from the denominator** and surfaced as *"unknown"* — never counted as matches
- Weights scale with your priority sliders
- Match scores update instantly in **both** marketplaces whenever your DNA changes

## 🤖 TasteBuddy — AI Shopping Companion

<div align="center">
<img src="docs/screenshots/insight-observatory.png" alt="Insight Observatory drawer over the 3D world" width="420">
</div>

A context-aware chat assistant grounded **strictly** in your stored DNA and real product attributes:

- Knows which product you're viewing and answers *"does this suit my preferences?"*
- Handles *"find backpacks under $100"* with live catalog queries from the database
- **Distinguishes temporary intent** (*"for a 3-day trip"*) from permanent preferences (*"I always prefer…"*)
- Proposes learned preferences and **asks before saving** — your data, your control
- Falls back gracefully to a data-driven offline mode if the AI service is unreachable — and reports exactly why

## 🎓 Preference Learning

Quick feedback buttons (too expensive, too bulky, wrong colour, too heavy…) create **candidate preferences** with a confidence score and reason. You confirm or reject them — confirmed preferences bloom in the **Discovery Garden** and instantly re-rank match scores across **both** marketplaces.

## 🔭 Insight Observatory

All analytics are computed **only** from your actual stored data — activity log, saved products, preference counts. No fabricated numbers.

## 🛡️ Privacy & Control

- Explicit preferences can **never** be silently overwritten by inferred ones — enforced in the app **and** at the database level via triggers
- AI responses are grounded strictly in stored data; unknown product attributes are always declared
- All analytics derive from real stored events only

## 🚀 Getting Started

```bash
# clone and install
git clone https://github.com/ivanmaktech/TastePass.git
cd TastePass
npm install

# configure environment (see .env.example)
#   VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY  — Supabase project
#   ILMU_API_KEY / ILMU_BASE_URL / ILMU_MODEL   — TasteBuddy AI (Anthropic-compatible)
cp .env.example .env   # then fill in your values

# run
npm run dev        # http://localhost:5173

# production build
npm run build
```

## 🧪 Backend Verification

```bash
npx tsx scripts/testBackend.ts
```
Runs **19 checks** covering the deterministic matching engine, explicit-overwrite protection (app + database), cross-marketplace consistency and live Supabase round-trips (auth, inserts, triggers, RLS isolation).

## 🗂️ Project Structure

```
src/
├── app/                      # App shell, routing, layout
├── components/
│   ├── 3d/                   # Three.js islands, KLCC skyline, lighting
│   ├── shopping/             # Product cards, detail modal, comparison
│   └── tastebuddy/           # AI chat widget
├── features/
│   ├── shopping-dna/         # Onboarding quiz
│   ├── product-matching/     # Deterministic scoring engine
│   ├── tastebuddy/           # Local fallback engine
│   └── preference-learning/  # Feedback → candidate preferences
├── worlds/                   # The five island experiences
├── services/                 # DNA, marketplace, matching, AI proxy
├── store/                    # Global state (context)
└── types/                    # Shared TypeScript models
api/                          # Serverless functions (TasteBuddy AI, extension sync)
supabase/migrations/          # Database schema + explicit-preference guard
docs/screenshots/             # App screenshots
```

## 🖥️ Tech Stack

**Frontend:** React 18 · TypeScript · Vite · Tailwind CSS · Framer Motion · React Router · Three.js (@react-three/fiber + drei)

**Backend:** Supabase (Postgres + Auth + RLS) · Vercel Serverless Functions · ILMU AI (Anthropic-compatible LLM API)

**Architecture:** The service layer (`src/services/store.ts`) wraps Supabase with localStorage fallback, sharing signatures with the PRD's backend model. Serverless functions use the Vercel Node `(req, res)` signature with a 60-second duration, Singapore region, and hardened upstream timeouts.

---

<div align="center">

**Learn once. Shop anywhere.** 🧬

</div>
