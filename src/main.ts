/**
 * TastePass — AI & Shopping Intelligence demo entry (Person 2 scope).
 *
 * Plain-DOM implementation so the backend/AI layer is fully testable before
 * the React Three Fiber universe (Person 1) lands. When src/App.tsx arrives,
 * each panel below maps 1:1 to a React component:
 *   - DNA Onboarding      → OnboardingQuiz.tsx
 *   - Product matching    → ProductMatcher.tsx
 *   - TasteBuddy chat     → TasteBuddyChat.tsx
 *   - TasteTrack learning → TasteTrackPanel.tsx
 *
 * All data flows through the shared services layer: dnaService,
 * matchingEngine, tasteTrackService, marketplaceService. No fabricated data.
 */
import type {
  OnboardingAnswers,
  TasteBuddyState,
} from './types/tastepass';
import { getShoppingDNA, saveOnboardingAnswers, confirmInferredPreference, rejectInferredPreference, processQuickFeedback,  } from './services/dnaService';
import type { QuickFeedbackTag } from './services/dnaService';
import { evaluateCatalogue } from './services/matchingEngine';
import { LOCAL_SEED_PRODUCTS } from './services/localStore';
import { getProductsByMarketplace, logBehaviourEvent } from './services/marketplaceService';
import { signInAsDemoUser } from './services/authService';
import type { TastePassUser } from './services/authService';
import { askTasteBuddy } from './services/tastebuddyClient';
import type { TasteBuddyChatMessage } from './services/tastebuddyClient';
import { applySuggestion, getTasteTrackInsights } from './services/tasteTrackService';
import type { TasteTrackInsight } from './services/tasteTrackService';

// ---------- state ----------

interface AppState {
  user: TastePassUser | null;
  dna: Awaited<ReturnType<typeof getShoppingDNA>> | null;
  products: typeof LOCAL_SEED_PRODUCTS;
  marketplace: 'Marketplace A' | 'Marketplace B' | 'All';
  ranked: ReturnType<typeof evaluateCatalogue>;
  selectedProductId: string | null;
  chat: TasteBuddyChatMessage[];
  buddyState: TasteBuddyState;
  insights: TasteTrackInsight | null;
  onboardingDone: boolean;
}

const state: AppState = {
  user: null,
  dna: null,
  products: LOCAL_SEED_PRODUCTS,
  marketplace: 'All',
  ranked: [],
  selectedProductId: null,
  chat: [],
  buddyState: 'idle',
  insights: null,
  onboardingDone: false,
};

// ---------- helpers ----------

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`Missing element: ${sel}`);
  return el;
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

async function refreshDNA(): Promise<void> {
  if (!state.user) return;
  state.dna = await getShoppingDNA(state.user.id);
  state.onboardingDone = state.dna.preferences.length > 0;
}

async function refreshRanking(): Promise<void> {
  const prefs = state.dna?.preferences ?? [];
  const pool =
    state.marketplace === 'All'
      ? state.products
      : state.products.filter((p) => p.marketplace === state.marketplace);
  state.ranked = evaluateCatalogue(pool, prefs);
}

async function refreshInsights(): Promise<void> {
  if (!state.user) return;
  state.insights = await getTasteTrackInsights(state.user.id, state.products);
}

// ---------- rendering ----------

function renderDNAHeader(): string {
  const dna = state.dna;
  if (!dna) return '';
  const count = dna.preferences.length;
  const explicit = dna.explicitPreferences.length;
  const inferred = dna.inferredPreferences.length;
  return `
    <div class="panel" id="dna-panel">
      <h2>🧬 Shopping DNA</h2>
      <div class="dna-meter"><div class="dna-fill" style="width:${dna.completeness}%"></div></div>
      <p><strong>${dna.completeness}% complete</strong> — ${count} preference${count === 1 ? '' : 's'}
      (${explicit} explicit, ${inferred} learned)${dna.shoppingPersonality ? ` · Persona: <em>${esc(dna.shoppingPersonality)}</em>` : ''}</p>
      <div class="chips">${dna.preferences
        .map(
          (p) => `<span class="chip ${p.preference_type}" title="${esc(p.reason ?? '')} · confidence ${Math.round(p.confidence * 100)}%">
            ${esc(p.category)}: ${esc(p.value)} ${p.preference_type === 'inferred' ? '✨' : ''}
          </span>`
        )
        .join('')}</div>
    </div>`;
}

function renderOnboarding(): string {
  if (state.onboardingDone) {
    return `<div class="panel"><h2>🧬 Onboarding complete</h2>
      <button id="btn-redo">Redo quiz (adds/updates explicit answers)</button></div>`;
  }
  const options = {
    style: ['Minimalist', 'Sporty', 'Professional', 'Casual', 'Trendy'],
    colour: ['Cream', 'Pastel', 'Bright', 'Black', 'Neutral'],
    quality: ['High durability', 'Water-resistant', 'Premium material', 'Lightweight build'],
    functionality: ['Laptop sleeve', 'Rain cover', 'Many compartments', 'Packable'],
    behaviour: ['Compare carefully before buying', 'Buy quickly on impulse', 'Research extensively', 'Follow recommendations'],
    personality: ['The Explorer', 'The Analyst', 'The Trendsetter', 'The Minimalist'],
  };
  return `
  <div class="panel" id="onboarding">
    <h2>🧬 Build your Shopping DNA</h2>
    <p class="muted">Tell TastePass what you like. Answers become explicit preferences — the strongest kind.</p>
    <label>1. Style</label>
    <select id="ob-style"><option value="">Skip</option>${options.style.map((o) => `<option>${o}</option>`).join('')}</select>
    <label>2. Favourite colour</label>
    <select id="ob-colour"><option value="">Skip</option>${options.colour.map((o) => `<option>${o}</option>`).join('')}</select>
    <label>3. Budget (RM)</label>
    <div class="row">
      <input id="ob-budget-min" type="number" placeholder="Min" min="0" />
      <input id="ob-budget-max" type="number" placeholder="Max" min="0" />
    </div>
    <label>4. Quality priorities (multi-select)</label>
    <select id="ob-quality" multiple size="3">${options.quality.map((o) => `<option>${o}</option>`).join('')}</select>
    <label>5. Functionality priorities (multi-select)</label>
    <select id="ob-function" multiple size="3">${options.functionality.map((o) => `<option>${o}</option>`).join('')}</select>
    <label>6. Shopping behaviour</label>
    <select id="ob-behaviour"><option value="">Skip</option>${options.behaviour.map((o) => `<option>${o}</option>`).join('')}</select>
    <label>7. Pick your shopping persona</label>
    <select id="ob-persona"><option value="">Skip</option>${options.personality.map((o) => `<option>${o}</option>`).join('')}</select>
    <button id="btn-save-dna">Save my Shopping DNA</button>
  </div>`;
}

function renderProducts(): string {
  return `
  <div class="panel" id="products-panel">
    <h2>🛍️ Matching Engine</h2>
    <div class="row">
      <select id="mp-select">
        <option value="All" ${state.marketplace === 'All' ? 'selected' : ''}>All marketplaces</option>
        <option value="Marketplace A" ${state.marketplace === 'Marketplace A' ? 'selected' : ''}>Marketplace A</option>
        <option value="Marketplace B" ${state.marketplace === 'Marketplace B' ? 'selected' : ''}>Marketplace B</option>
      </select>
      <span class="muted">${state.ranked.length} products scored deterministically against your DNA</span>
    </div>
    <div id="product-list">
      ${state.ranked
        .map((s, i) => {
          const a = s.assessment;
          const known = a.unknownAttributes.length;
          return `
        <div class="product ${s.product.id === state.selectedProductId ? 'selected' : ''}" data-idx="${i}">
          <div class="score-ring" style="--score:${a.score}">${a.score}</div>
          <div class="product-body">
            <div class="product-title">
              ${esc(s.product.title)}
              ${s.badge ? `<span class="badge ${s.badge.replace(/ /g, '-').toLowerCase()}">${s.badge}</span>` : ''}
            </div>
            <div class="muted">${esc(s.product.brand)} · RM ${s.product.price.toFixed(2)} · ${esc(s.product.marketplace)} · ${esc(s.product.style ?? 'style unknown')} · ${esc(s.product.colour ?? 'colour unknown')}</div>
            <div class="explain">
              ${a.matchedReasons.map((r) => `<div class="match">✔ ${esc(r)}</div>`).join('')}
              ${a.mismatches.map((r) => `<div class="mismatch">✖ ${esc(r)}</div>`).join('')}
              ${known > 0 ? `<div class="unknown">? ${known} attribute${known === 1 ? '' : 's'} unknown (excluded from score, never guessed)</div>` : ''}
              <div class="muted">Coverage: ${a.informationCoverage}% of your DNA scorable for this product</div>
            </div>
            <div class="feedback-row" data-pid="${esc(s.product.id)}" data-mp="${esc(s.product.marketplace)}">
              <button class="fb" data-tag="I like this">👍 Like</button>
              <button class="fb" data-tag="Too expensive">💸 Too expensive</button>
              <button class="fb" data-tag="Too bulky">📦 Too bulky</button>
              <button class="fb" data-tag="Wrong colour">🎨 Wrong colour</button>
              <button class="fb" data-tag="Not my style">🚫 Not my style</button>
              <button class="fb" data-tag="I prefer something lighter">🪶 Lighter</button>
              <button class="ask-buddy" data-idx="${i}">🧠 Ask TasteBuddy</button>
            </div>
          </div>
        </div>`;
        })
        .join('')}
    </div>
  </div>`;
}

function renderBuddy(): string {
  const stateLabel: Record<TasteBuddyState, string> = {
    idle: '😴 idle', greeting: '👋 greeting', thinking: '🤔 thinking',
    happy: '😊 happy', surprised: '😲 surprised', concerned: '🧐 concerned',
  };
  return `
  <div class="panel" id="buddy-panel">
    <h2>🧠 TasteBuddy <span class="muted" id="buddy-state">${stateLabel[state.buddyState]}</span></h2>
    <p class="muted">Explains matches with REAL attributes only. Permanent preference changes are proposed, never applied silently.</p>
    <div id="chat-log">
      ${state.chat
        .map(
          (m) => `<div class="msg ${m.role}"><b>${m.role === 'user' ? 'You' : 'TasteBuddy'}:</b> ${esc(m.content)}
            ${m.proposedPreference ? `<div class="proposal">💡 Proposed preference: <em>${esc(m.proposedPreference.category)} / ${esc(m.proposedPreference.preference_key)} = ${esc(m.proposedPreference.value)}</em> (${esc(m.proposedPreference.reason)}) — see TasteTrack panel to confirm.</div>` : ''}
          </div>`
        )
        .join('') || '<div class="muted">Say hi, or pick a product and ask "Is this good for me?"</div>'}
    </div>
    <div class="row">
      <input id="chat-input" placeholder="e.g. I always prefer minimalist bags — remember that" />
      <button id="btn-send">Send</button>
    </div>
  </div>`;
}

function renderTasteTrack(): string {
  const it = state.insights;
  if (!it) return '';
  return `
  <div class="panel" id="track-panel">
    <h2>📈 TasteTrack — preference learning</h2>
    <p class="muted">Learns from what you DO. Suggestions need your confirmation; inferred never overwrites explicit.</p>
    <div class="stats">
      <span>👀 ${it.viewCount} views</span>
      <span>💾 ${it.saveCount} saves</span>
      <span>💬 ${it.feedbackCount} feedback</span>
      <span>⚖️ ${it.compareCount} comparisons</span>
      <span>✨ ${it.learnedCount} learned preferences</span>
    </div>
    ${it.suggestions.length === 0
      ? '<p class="muted">No new patterns yet — browse, like and give feedback to train your TasteTrack.</p>'
      : `<div id="suggestions">${it.suggestions
          .map(
            (s, i) => `
        <div class="suggestion">
          <div>✨ <strong>${esc(s.category)} / ${esc(s.preference_key)} = ${esc(s.value)}</strong>
            <span class="muted">(confidence ${Math.round(s.confidence * 100)}%)</span></div>
          <div class="muted">${esc(s.reason)}</div>
          <div class="row">
            <button class="acc-sugg" data-i="${i}">✔ Accept</button>
            <button class="rej-sugg" data-i="${i}">✖ Dismiss</button>
          </div>
        </div>`
          )
          .join('')}</div>`}
    ${(() => {
      const inferred = state.dna?.inferredPreferences ?? [];
      if (inferred.length === 0) return '';
      return `<h3>Learned preferences — confirm or reject</h3>${inferred
        .map(
          (p) => `
      <div class="suggestion">
        <div>${esc(p.category)} / ${esc(p.preference_key)} = <strong>${esc(p.value)}</strong>
        <span class="muted">(confidence ${Math.round(p.confidence * 100)}%, from ${esc(p.source)})</span></div>
        <div class="muted">${esc(p.reason ?? '')}</div>
        <div class="row">
          <button class="acc-pref" data-id="${esc(p.id)}">✔ Make explicit</button>
          <button class="rej-pref" data-id="${esc(p.id)}">✖ Reject</button>
        </div>
      </div>`
        )
        .join('')}`;
    })()}
  </div>`;
}

function render(): void {
  const root = $('#root');
  root.innerHTML = `
    <header>
      <h1>TastePass <span class="muted">— AI & Shopping Intelligence</span></h1>
      <p class="muted">Signed in as ${esc(state.user?.displayName ?? 'guest')}${state.user?.isDemo ? ' (demo)' : ''}</p>
    </header>
    <main>
      ${state.dna ? renderDNAHeader() : ''}
      ${renderOnboarding()}
      ${renderProducts()}
      ${renderBuddy()}
      ${renderTasteTrack()}
    </main>`;
  bindEvents();
}

// ---------- events ----------

function bindEvents(): void {
  const saveBtn = document.querySelector<HTMLButtonElement>('#btn-save-dna');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      if (!state.user) return;
      const answers: OnboardingAnswers = {
        style: $<HTMLSelectElement>('#ob-style').value || undefined,
        colour: $<HTMLSelectElement>('#ob-colour').value || undefined,
        budgetMin: $<HTMLInputElement>('#ob-budget-min').value ? Number($<HTMLInputElement>('#ob-budget-min').value) : undefined,
        budgetMax: $<HTMLInputElement>('#ob-budget-max').value ? Number($<HTMLInputElement>('#ob-budget-max').value) : undefined,
        qualityPriorities: [...$<HTMLSelectElement>('#ob-quality').selectedOptions].map((o) => o.value),
        functionalityPriorities: [...$<HTMLSelectElement>('#ob-function').selectedOptions].map((o) => o.value),
        shoppingBehaviour: $<HTMLSelectElement>('#ob-behaviour').value || undefined,
        shoppingPersonality: $<HTMLSelectElement>('#ob-persona').value || undefined,
      };
      const { error } = await saveOnboardingAnswers(state.user.id, answers);
      if (error) alert(error);
      await refreshDNA();
      await refreshRanking();
      await refreshInsights();
      render();
    };
  }

  const redo = document.querySelector<HTMLButtonElement>('#btn-redo');
  if (redo) redo.onclick = () => { state.onboardingDone = false; render(); };

  const mp = document.querySelector<HTMLSelectElement>('#mp-select');
  if (mp) {
    mp.onchange = async () => {
      state.marketplace = mp.value as AppState['marketplace'];
      // Live catalogue: prefer Supabase when configured, seeds otherwise.
      if (state.marketplace !== 'All') {
        state.products = await getProductsByMarketplace(state.marketplace);
      } else {
        state.products = LOCAL_SEED_PRODUCTS;
      }
      await refreshRanking();
      render();
    };
  }

  document.querySelectorAll<HTMLElement>('.product').forEach((el) => {
    el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      const idx = Number(el.dataset.idx);
      state.selectedProductId = state.ranked[idx]?.product.id ?? null;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('button.fb').forEach((btn) => {
    btn.onclick = async () => {
      if (!state.user) return;
      const row = btn.closest<HTMLElement>('.feedback-row')!;
      const pid = row.dataset.pid!;
      const product = state.products.find((p) => p.id === pid);
      const tag = btn.dataset.tag as QuickFeedbackTag;
      const result = await processQuickFeedback(state.user.id, tag, {
        id: pid,
        marketplace: row.dataset.mp ?? '',
        style: product?.style ?? null,
        colour: product?.colour ?? null,
        price: product?.price ?? null,
      });
      await logBehaviourEvent(state.user.id, {
        product_id: pid,
        marketplace: (row.dataset.mp as 'Marketplace A' | 'Marketplace B' | null) ?? null,
        event_type: 'feedback',
        feedback_tag: tag,
        metadata: { inferredValue: result.preference?.value ?? null },
      });
      await refreshDNA();
      await refreshRanking();
      await refreshInsights();
      render();
    };
  });

  document.querySelectorAll<HTMLButtonElement>('button.ask-buddy').forEach((btn) => {
    btn.onclick = async () => {
      const idx = Number(btn.dataset.idx);
      const scored = state.ranked[idx];
      if (!scored || !state.user) return;
      state.selectedProductId = scored.product.id;
      state.chat.push({ role: 'user', content: `Is "${scored.product.title}" a good match for me?` });
      state.buddyState = 'thinking';
      render();
      try {
        const res = await askTasteBuddy({
          message: `Explain why this product scores ${scored.assessment.score} for me.`,
          userId: state.user.id,
          shoppingDNA: state.dna,
          currentProduct: scored.product,
          currentAssessment: scored.assessment,
          marketplace: scored.product.marketplace,
        });
        state.chat.push({ role: 'assistant', content: res.reply, proposedPreference: res.proposedPreference, buddyState: res.buddyState });
        state.buddyState = res.buddyState;
      } catch (err) {
        state.chat.push({ role: 'assistant', content: `TasteBuddy is unavailable right now: ${(err as Error).message}` });
        state.buddyState = 'concerned';
      }
      await logBehaviourEvent(state.user.id, { product_id: scored.product.id, marketplace: scored.product.marketplace, event_type: 'view' });
      await refreshInsights();
      render();
    };
  });

  const send = document.querySelector<HTMLButtonElement>('#btn-send');
  if (send) {
    send.onclick = async () => {
      const input = document.querySelector<HTMLInputElement>('#chat-input');
      const message = input?.value.trim();
      if (!message || !state.user) return;
      input!.value = '';
      state.chat.push({ role: 'user', content: message });
      state.buddyState = 'thinking';
      render();
      try {
        const res = await askTasteBuddy({
          message,
          userId: state.user.id,
          shoppingDNA: state.dna,
          currentProduct: state.products.find((p) => p.id === state.selectedProductId) ?? null,
        });
        state.chat.push({ role: 'assistant', content: res.reply, proposedPreference: res.proposedPreference, buddyState: res.buddyState });
        state.buddyState = res.buddyState;
      } catch (err) {
        state.chat.push({ role: 'assistant', content: `TasteBuddy is unavailable right now: ${(err as Error).message}` });
        state.buddyState = 'concerned';
      }
      render();
    };
  }

  document.querySelectorAll<HTMLButtonElement>('.acc-sugg, .rej-sugg').forEach((btn) => {
    btn.onclick = async () => {
      if (!state.user || !state.insights) return;
      const i = Number(btn.dataset.i);
      const sugg = state.insights.suggestions[i];
      if (!sugg) return;
      if (btn.classList.contains('acc-sugg')) {
        await applySuggestion(state.user.id, sugg, 'tastetrack:suggestion_confirmed');
      }
      await refreshDNA();
      await refreshRanking();
      await refreshInsights();
      render();
    };
  });

  document.querySelectorAll<HTMLButtonElement>('.acc-pref, .rej-pref').forEach((btn) => {
    btn.onclick = async () => {
      if (!state.user) return;
      const id = btn.dataset.id!;
      if (btn.classList.contains('acc-pref')) {
        await confirmInferredPreference(state.user.id, id);
      } else {
        await rejectInferredPreference(state.user.id, id);
      }
      await refreshDNA();
      await refreshRanking();
      await refreshInsights();
      render();
    };
  });
}

// ---------- bootstrap ----------

async function init(): Promise<void> {
  $('#root').innerHTML = '<p style="margin:48px">Loading TastePass…</p>';
  const { user } = await signInAsDemoUser();
  state.user = user;
  await refreshDNA();
  await refreshRanking();
  await refreshInsights();
  render();
}

init().catch((err) => {
  $('#root').innerHTML = `<p style="margin:48px;color:#b00020">Failed to start: ${esc(String(err))}</p>`;
});
