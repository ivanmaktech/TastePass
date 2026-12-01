import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { TasteBuddyWidget } from '../components/tastebuddy/TasteBuddyWidget'

const navItems = [
  { to: '/', label: 'Home', icon: '🏝️' },
  { to: '/dna', label: 'DNA', icon: '💎' },
  { to: '/marketplace', label: 'Market', icon: '🏬' },
  { to: '/garden', label: 'Garden', icon: '🌸' },
  { to: '/observatory', label: 'Insights', icon: '🔭' },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-universe font-body text-ink">
      {/* top bar */}
      <header className="sticky top-0 z-30 border-b border-white/40 bg-white/40 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 rounded-xl px-2 py-1 font-display text-lg font-bold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500"
          >
            <span className="text-2xl">🧬</span> TastePass
          </button>
          {location.pathname !== '/' && (
            <button
              onClick={() => navigate(-1)}
              className="rounded-full border border-lavender-200 bg-white/60 px-3 py-1 text-xs font-medium text-ink-soft transition hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500"
            >
              ← Back
            </button>
          )}
          <span className="ml-auto hidden text-xs text-ink-faint sm:block">Learn once. Shop anywhere.</span>
        </div>
      </header>

      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        {children}
      </motion.main>

      {/* bottom world navigation */}
      <nav
        aria-label="World navigation"
        className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2"
      >
        <div className="flex items-center gap-1 rounded-full border border-white/60 bg-white/60 px-2 py-1.5 shadow-glass-lg backdrop-blur-2xl">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 sm:px-4 sm:text-sm ${
                  isActive
                    ? 'bg-gradient-to-r from-lavender-500 to-lavender-400 text-white shadow-glow'
                    : 'text-ink-soft hover:bg-white/80'
                }`
              }
            >
              <span aria-hidden>{item.icon}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <TasteBuddyWidget />
    </div>
  )
}
