import { useNavigate } from 'react-router-dom'
import { OnboardingQuiz } from '../features/shopping-dna/OnboardingQuiz'

export function OnboardingPage() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-universe px-4 py-10 font-body text-ink">
      <div className="mb-8 text-center">
        <span className="inline-block animate-float text-6xl">🧬</span>
        <h1 className="mt-3 font-display text-3xl font-bold">Build your Shopping DNA</h1>
        <p className="mt-2 max-w-sm text-sm text-ink-soft">
          🤖 TasteBuddy here! A few quick questions (about a minute) and I'll personalise every product
          score across both marketplaces. Skip anything you'd rather not answer.
        </p>
      </div>
      <OnboardingQuiz onComplete={() => navigate('/')} />
    </div>
  )
}
