import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import './index.css'

// Global error trap: render-loop/WebGL crashes currently blank the page; surface
// them visibly so we can diagnose instead of a silent black screen.
function showFatal(label, msg, stack) {
  document.title = label + ': ' + msg.slice(0, 200)
  const el = document.createElement('pre')
  el.style.cssText =
    'position:fixed;inset:auto 12px 12px 12px;z-index:99999;background:#7f1d1d;color:#fff;' +
    'padding:12px;font:12px monospace;white-space:pre-wrap;max-height:45vh;overflow:auto;border-radius:8px'
  el.textContent = label + '\n\n' + msg + '\n\n' + stack.split('\n').slice(0, 6).join('\n')
  document.body.appendChild(el)
}
window.addEventListener('error', (e) => {
  showFatal('ERROR', e.message || 'unknown', e.error && e.error.stack ? e.error.stack : '')
})
window.addEventListener('unhandledrejection', (e) => {
  const reason = e.reason as Error
  showFatal('REJECTION', reason && reason.message ? reason.message : String(e.reason), reason && reason.stack ? reason.stack : '')
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
