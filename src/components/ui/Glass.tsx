import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export function GlassPanel({
  children,
  className = '',
  hover = false,
}: {
  children: ReactNode
  className?: string
  hover?: boolean
}) {
  return (
    <motion.div
      whileHover={hover ? { y: -3 } : undefined}
      className={`rounded-3xl border border-white/60 bg-white/55 backdrop-blur-xl shadow-glass ${className}`}
    >
      {children}
    </motion.div>
  )
}

export function GlassButton({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled,
  title,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'danger'
  className?: string
  disabled?: boolean
  title?: string
}) {
  const styles = {
    primary:
      'bg-gradient-to-r from-lavender-500 to-lavender-400 text-white shadow-glow hover:from-lavender-600 hover:to-lavender-500',
    ghost: 'bg-white/60 text-ink border border-lavender-200 hover:bg-white/90',
    danger: 'bg-rose-100 text-rose-700 border border-rose-200 hover:bg-rose-200',
  }[variant]
  return (
    <button
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 disabled:opacity-40 disabled:cursor-not-allowed ${styles} ${className}`}
    >
      {children}
    </button>
  )
}

export function Badge({
  children,
  tone = 'lavender',
}: {
  children: ReactNode
  tone?: 'lavender' | 'pink' | 'turquoise' | 'gold' | 'grey'
}) {
  const tones = {
    lavender: 'bg-lavender-100 text-lavender-600 border-lavender-200',
    pink: 'bg-pink-100 text-pink-600 border-pink-200',
    turquoise: 'bg-teal-50 text-teal-600 border-teal-200',
    gold: 'bg-amber-50 text-amber-600 border-amber-200',
    grey: 'bg-slate-100 text-slate-500 border-slate-200',
  }[tone]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones}`}>
      {children}
    </span>
  )
}

export function SectionTitle({ children, subtitle }: { children: ReactNode; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl font-semibold text-ink">{children}</h2>
      {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
    </div>
  )
}

/** Decorative floating particles for the fantasy atmosphere. Pure CSS, cheap. */
export function FloatingParticles() {
  const particles = Array.from({ length: 14 }, (_, i) => ({
    left: `${(i * 37) % 100}%`,
    top: `${(i * 53) % 100}%`,
    delay: `${(i % 7) * 1.3}s`,
    size: i % 3 === 0 ? 10 : 6,
    opacity: 0.25 + (i % 4) * 0.1,
  }))
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {particles.map((p, i) => (
        <div
          key={i}
          className="absolute rounded-full animate-drift"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            animationDelay: p.delay,
            background:
              i % 3 === 0
                ? 'radial-gradient(circle, rgba(167,139,250,0.9), transparent)'
                : i % 3 === 1
                  ? 'radial-gradient(circle, rgba(249,213,229,0.9), transparent)'
                  : 'radial-gradient(circle, rgba(168,230,224,0.9), transparent)',
          }}
        />
      ))}
    </div>
  )
}
