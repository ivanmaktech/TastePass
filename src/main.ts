/**
 * TastePass — temporary entry point so `vite build` succeeds before the
 * frontend teammates land the real 3D React app. It proves the deploy
 * pipeline works and mounts the shared services/type layer.
 * Safe to replace entirely when src/App.tsx arrives.
 */
import { DEFAULT_MATCHING_WEIGHTS } from './types/tastepass';
import { evaluateCatalogue } from './services/matchingEngine';
import { LOCAL_SEED_PRODUCTS } from './services/localStore';

const app = document.getElementById('root');
if (app) {
  // Minimal smoke UI: rank the offline seed catalogue with empty preferences
  // to prove types, services and the build pipeline are wired up.
  const ranked = evaluateCatalogue(LOCAL_SEED_PRODUCTS, []);
  app.innerHTML = `
    <div style="font-family: system-ui; max-width: 640px; margin: 48px auto; color: #4a3f6b;">
      <h1>TastePass backend is live 🚀</h1>
      <p>Build pipeline verified. Default matching weights:
        Style ${DEFAULT_MATCHING_WEIGHTS.style} / Budget ${DEFAULT_MATCHING_WEIGHTS.budget} /
        Colour ${DEFAULT_MATCHING_WEIGHTS.colour} / Features ${DEFAULT_MATCHING_WEIGHTS.features} /
        Brand ${DEFAULT_MATCHING_WEIGHTS.brand}.</p>
      <p>Frontend (React + Three.js universe) is being built by the frontend team.</p>
      <h2>Seed catalogue (unpersonalised order)</h2>
      <ul>${ranked
        .map(
          (r) =>
            `<li>${r.assessment.score}% — ${r.product.title} (RM ${r.product.price}, ${r.product.marketplace})</li>`
        )
        .join('')}</ul>
      <p style="font-size: 13px; color: #8a80a8;">APIs: <code>/api/tastebuddy</code>, <code>/api/extension-sync</code></p>
    </div>
  `;
}

// Keep a typed reference so the bundler checks this module fully.
void DEFAULT_MATCHING_WEIGHTS.style;
