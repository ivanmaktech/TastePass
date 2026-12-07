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

## 🎯 The Problem We're Solving

Online shopping has a personalisation problem — and it affects everyone:

| For shoppers | For the platforms |
|---|---|
| 🔄 **Starting from zero everywhere** — your preferences live in silos. Amazon doesn't know what you told Zalando. Every app makes you re-explain yourself | 📊 **Generic recommendations** — popular items dominate; niche but genuinely-fitting products never surface |
| 🗣️ **Repeating yourself endlessly** — "no bulky bags, I prefer minimalist, under RM 200" — again, and again, on every platform | 🤖 **AI assistants with amnesia** — chatbots forget you the moment the session ends |
| 🎁 **Bad purchase decisions** — reviews tell you about the *product*, never whether it fits *you* | 🔍 **No trust in the scoring** — black-box algorithms offer no explanation of why something was recommended |
| 🧳 **Context-blind suggestions** — nothing adapts to real situations like "lightweight bag for a 3-day trip" | |

The result: hours wasted comparing products that were never right for you, and a genuine loss of trust in online shopping.

## 💡 Our Solution

**TastePass** turns your shopping preferences into a **persistent, portable Shopping DNA profile** — and wraps it in an experience that makes preference management genuinely enjoyable:

1. **Teach it once.** A one-minute visual quiz in the DNA Sanctuary captures your style, colours, budget and priorities.
2. **Let AI work for you.** TasteBuddy, your AI companion, evaluates real products against your DNA — grounded strictly in actual product data, honest about what it doesn't know, and always asking before it saves anything about you.
3. **Watch it learn.** Quick feedback ("too bulky", "wrong colour") becomes structured, confidence-scored preferences — proposed, never imposed. You confirm; you stay in control.
4. **Carry it everywhere.** One DNA, applied consistently across two marketplaces with different catalogues — proving the profile is truly portable.

All of this inside a fully interactive **3D miniature Kuala Lumpur** — five themed islands connected by bridges, with the Petronas Twin Towers as the centrepiece — because preference management shouldn't feel like filling out a form.

## 🌟 How It Impacts Users

- **⏱️ Hours saved** — the engine evaluates every product in the catalog against your DNA instantly. What used to be an evening of comparison shopping becomes seconds of scanning match scores.
- **🎯 Better decisions** — transparent match scores with reasons (*why* it matches, what's unknown), so you trust the recommendation instead of guessing.
- **🧠 Compounding value** — every feedback makes the DNA smarter. The profile you build today makes every future purchase decision faster and more accurate — across every marketplace.
- **🔐 Genuine data ownership** — explicit preferences are structurally protected from silent AI overwrites (enforced at the database level), unknown product attributes are honestly declared, and all analytics come only from your real stored activity. You can inspect, edit or delete every single preference.
- **🌍 A portable identity** — the architecture proves the DNA concept works across *any* marketplace that adopts the model. Today: two demo marketplaces. Tomorrow: any partner store.

---

## 📊 User Testing Report

TastePass was tested with **5 real users** on the live deployment — 96% task completion across 5 scripted tasks covering onboarding, personalised evaluation, AI chat, preference learning and insights.

- ✅ All testers built a Shopping DNA profile without help
- ✅ Match scores + reasons were understood immediately and trusted
- ✅ The confirm-before-save learning flow was called "trust-building"
- ✅ Discovery Garden's garden metaphor was the most-liked feature

📄 **[Read the full User Testing Report](docs/USER_REPORT.md)** — tasks, timings, findings, quotes and live backend metrics.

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
