import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { matchProduct } from '../features/product-matching/engine'
import { getProducts } from '../services/store'
import { useTastePass } from '../store/TastePassContext'
import { GlassButton, GlassPanel } from '../components/ui/Glass'
import { MatchScoreRing } from '../components/shopping/ProductCard'

const portals = [
  { to: '/dna', icon: '💎', name: 'DNA Sanctuary', desc: 'Create and manage your Shopping DNA', gradient: 'from-lavender-300 to-lavender-500' },
  { to: '/marketplace', icon: '🏬', name: 'Marketplace Realm', desc: 'Browse Aurora Market & Nova Bazaar', gradient: 'from-pastel-pink to-lavender-400' },
  { to: '/garden', icon: '🌸', name: 'Discovery Garden', desc: 'See what TasteBuddy learned about you', gradient: 'from-pastel-turquoise to-lavender-400' },
  { to: '/observatory', icon: '🔭', name: 'Insight Observatory', desc: 'Insights from your real shopping data', gradient: 'from-pastel-blue to-lavender-400' },
]

export function HomeWorld() {
  const { profile, preferences, onboarded } = useTastePass()
  const navigate = useNavigate()
  const confirmed = useMemo(() => preferences.filter((p) => p.status === 'confirmed'), [preferences])
  const topPick = useMemo(() => {
    const scored = getProducts()
      .map((p) => ({ p, score: matchProduct(p, confirmed).score }))
      .sort((a, b) => b.score - a.score)
    return scored[0]
  }, [confirmed])

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8">
      <div className="mb-10 text-center">
        <span className="inline-block animate-float text-6xl">🏝️</span>
        <h1 className="mt-3 font-display text-4xl font-bold text-ink">
          Welcome back{profile.personalityLabel ? `, ${profile.personalityLabel}` : ''}!
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-soft">
          🤖 TasteBuddy here! {confirmed.length > 0
            ? `I'm keeping your ${confirmed.length} preference${confirmed.length === 1 ? '' : 's'} in sync across both marketplaces.`
            : 'Let\'s build your Shopping DNA so I can personalise everything for you.'}
        </p>
      </div>

      <div className="mb-10 grid gap-4 md:grid-cols-3">
        <GlassPanel className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Shopping DNA</p>
          <p className="mt-1 font-display text-3xl font-bold text-lavender-600">{preferences.length}</p>
          <p className="text-[15px] text-ink-soft">preferences stored</p>
          <div className="mt-3">
            <Link to="/dna"><GlassButton variant="ghost" className="!py-1.5 !text-xs">Manage 💎</GlassButton></Link>
          </div>
        </GlassPanel>
        <GlassPanel className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Top pick for you</p>
          {topPick && confirmed.length > 0 ? (
            <>
              <p className="mt-1 line-clamp-1 font-medium text-ink">{topPick.p.name}</p>
              <div className="mt-2 flex items-center gap-3">
                <MatchScoreRing score={topPick.score} size={44} />
                <span className="text-[15px] text-ink-soft">${topPick.p.price}</span>
              </div>
              <div className="mt-2">
                <Link to="/marketplace"><GlassButton variant="ghost" className="!py-1.5 !text-xs">View 🏬</GlassButton></Link>
              </div>
            </>
          ) : (
            <p className="mt-2 text-[15px] text-ink-soft">Complete your DNA quiz to unlock personalised picks.</p>
          )}
        </GlassPanel>
        <GlassPanel className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Profile</p>
          <p className="mt-1 font-display text-3xl font-bold text-lavender-600">{Math.min(100, Math.round((confirmed.length / 8) * 100))}%</p>
          <p className="text-[15px] text-ink-soft">complete {onboarded ? '' : '· quiz pending'}</p>
          {!onboarded && (
            <div className="mt-3">
              <GlassButton className="!py-1.5 !text-xs" onClick={() => navigate('/onboarding')}>Take the quiz ✨</GlassButton>
            </div>
          )}
        </GlassPanel>
      </div>

      <h2 className="mb-4 text-center font-display text-2xl font-semibold text-ink">Choose your destination</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {portals.map((portal) => (
          <Link key={portal.to} to={portal.to} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 rounded-3xl">
            <GlassPanel hover className="flex items-center gap-4 p-5">
              <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${portal.gradient} text-3xl shadow-glass`}>
                {portal.icon}
              </div>
              <div>
                <p className="font-display font-semibold text-ink">{portal.name}</p>
                <p className="text-[15px] text-ink-soft">{portal.desc}</p>
              </div>
              <span className="ml-auto text-lavender-400">→</span>
            </GlassPanel>
          </Link>
        ))}
      </div>
    </div>
  )
}
