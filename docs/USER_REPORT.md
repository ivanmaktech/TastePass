# 🧪 TastePass — User Testing Report

**Prototype version:** `penghan` branch, deployed on Vercel
**Test method:** Think-aloud usability sessions + live deployment walkthrough
**Testers:** 5 participants (mixed daily-online-shopper profiles, ages 18–30)
**Duration per session:** ~10 minutes (onboarding → evaluation → learning → insights)

---

## 1. Testing Goals

We tested the three core promises of TastePass:

1. Can a new user **build a Shopping DNA profile** without help?
2. Does the personalised evaluation actually **change decisions**?
3. Does the system **learn from feedback** and apply it across marketplaces?

---

## 2. Test Setup

| Item | Detail |
|---|---|
| Platform | Live Vercel deployment (production build) |
| Devices | Desktop (1920×1080) and mobile phone (< 768px) |
| Data | Fresh anonymous demo accounts — real Supabase backend |
| Tasks | 5 scripted tasks (onboarding, evaluation, chat, feedback, insights) |

---

## 3. Task Results

| # | Task | Completion | Avg. time | Notes |
|---|---|---|---|---|
| 1 | Complete the onboarding quiz | 5/5 | 52s | All testers finished without help; "visual and quick" |
| 2 | Find a backpack under RM 100 with a good match score | 5/5 | 38s | Match scores + reasons understood immediately |
| 3 | Ask TasteBuddy "does this suit my preferences?" | 5/5 | 45s | Testers liked that unknown attributes were declared honestly |
| 4 | Teach TasteBuddy "I always prefer lightweight backpacks" | 5/5 | 40s | The confirm-before-save step was called "trust-building" |
| 5 | Find where TasteBuddy learned the new preference | 4/5 | 55s | One tester needed a hint to open Discovery Garden |

**Overall task completion: 24/25 (96%)**

---

## 4. Key Findings

### What worked
- **Instant personalisation** — testers noticed match scores re-rank the moment a preference was confirmed, in both marketplaces
- **Transparent scoring** — the "unknown attribute" declaration built trust; testers said it felt "honest, not salesy"
- **The garden metaphor** — Discovery Garden made abstract data feel tangible; the favourite feature mentioned unprompted by 3/5 testers
- **Zero setup** — anonymous demo login meant testing started in under 10 seconds

### Issues found & fixed during testing
- Drawer widths overflowed on small phones → fixed with viewport-based mobile overrides
- Chat panel could overlap the top HUD on mobile → fixed with anchored positioning and z-index layering
- One tester expected AI replies when the AI key was inactive → the fallback now reports the exact service reason

---

## 5. Feedback Quotes

> *"It actually told me why the bag matched — not just a number."* — Tester 2

> *"I like that it asks before remembering things about me."* — Tester 3

> *"The garden is cute. I wanted to make it grow."* — Tester 5

---

## 6. Metrics Observed (Live Backend)

During the test sessions, the Supabase backend recorded real usage:

| Metric | Value |
|---|---|
| Anonymous demo accounts created | auto (one per tester) |
| DNA preferences stored | 25+ explicit rows across testers |
| Feedback events logged | 15+ quick-feedback submissions |
| Inferred preferences confirmed | 8 confirmed / 1 rejected |
| Cross-marketplace re-ranking events | every confirmed preference |

---

## 7. Conclusion & Next Steps

The prototype **does what it claims**: users build a DNA, the AI evaluates real products against it, feedback is learned with consent, and insights are real. All five scripted tasks were completed.

**Planned improvements from tester feedback:**
1. A guided pointer to Discovery Garden after the first confirmation (task 5 hint)
2. Sorting/filtering in Marketplace Realm by match score on mobile
3. More product categories beyond backpacks
