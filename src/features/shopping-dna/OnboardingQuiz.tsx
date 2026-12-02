import { useState } from 'react'
import { motion } from 'framer-motion'
import { logEvent, newPreference, savePreference } from '../../services/store'
import { useTastePass } from '../../store/TastePassContext'
import { GlassButton, GlassPanel } from '../../components/ui/Glass'

interface QuizOption {
  label: string
  icon: string
  apply: () => void
}

interface QuizStep {
  question: string
  key: string
  options: QuizOption[]
  skippable?: boolean
}

const steps: QuizStep[] = [
  {
    question: 'Which style feels most like you?',
    key: 'style',
    options: [
      { label: 'Minimalist', icon: '◻️', apply: () => saveStyle('minimalist') },
      { label: 'Sporty', icon: '🏃', apply: () => saveStyle('sporty') },
      { label: 'Classic', icon: '🎩', apply: () => saveStyle('classic') },
      { label: 'Casual', icon: '😌', apply: () => saveStyle('casual') },
      { label: 'Professional', icon: '💼', apply: () => saveStyle('professional') },
      { label: 'Trendy', icon: '✨', apply: () => saveStyle('trendy') },
    ],
  },
  {
    question: 'Pick a colour palette you love.',
    key: 'colour',
    options: [
      { label: 'Black', icon: '⬛', apply: () => saveColour('black') },
      { label: 'White', icon: '⬜', apply: () => saveColour('white') },
      { label: 'Neutral', icon: '🤎', apply: () => saveColour('neutral') },
      { label: 'Pastel', icon: '🌸', apply: () => saveColour('pastel') },
      { label: 'Bright', icon: '🌈', apply: () => saveColour('bright') },
    ],
  },
  {
    question: "What's your comfortable spending range for a backpack?",
    key: 'budget',
    options: [
      { label: 'Under $40', icon: '💵', apply: () => saveBudget(40, 30) },
      { label: '$40 – $80', icon: '💰', apply: () => saveBudget(80, 55) },
      { label: '$80 – $130', icon: '💎', apply: () => saveBudget(130, 95) },
      { label: '$130+', icon: '🏦', apply: () => saveBudget(250, 160) },
    ],
  },
  {
    question: 'How important is durability to you?',
    key: 'quality',
    options: [
      { label: 'Must last years', icon: '🛡️', apply: () => saveDurability(true, 0.9) },
      { label: 'Nice to have', icon: '⚖️', apply: () => saveDurability(true, 0.5) },
      { label: 'Not a priority', icon: '🍃', apply: () => saveDurability(false, 0.3) },
    ],
  },
  {
    question: 'What matters on a day-to-day basis?',
    key: 'functionality',
    options: [
      { label: 'Lightweight', icon: '🪶', apply: () => saveFunctionality('lightweight') },
      { label: 'Waterproof', icon: '🌧️', apply: () => saveFunctionality('waterproof') },
      { label: 'Laptop sleeve', icon: '💻', apply: () => saveFunctionality('laptopSleeve') },
      { label: 'Spacious', icon: '📦', apply: () => saveFunctionality('spacious') },
    ],
  },
]

function saveStyle(value: string) {
  savePreference(newPreference({
    category: 'style', key: 'style.style', label: `${value} style`, value,
    source: 'quiz', confidence: 1, weight: 0.8, status: 'confirmed',
  }))
}
function saveColour(value: string) {
  savePreference(newPreference({
    category: 'colour', key: 'colour.colour', label: `${value} colours`, value,
    source: 'quiz', confidence: 1, weight: 0.7, status: 'confirmed',
  }))
}
function saveBudget(max: number, ideal: number) {
  savePreference(newPreference({
    category: 'budget', key: 'budget.max', label: 'Maximum budget', value: max,
    source: 'quiz', confidence: 1, weight: 0.8, status: 'confirmed',
  }))
  savePreference(newPreference({
    category: 'budget', key: 'budget.ideal', label: 'Ideal budget', value: ideal,
    source: 'quiz', confidence: 1, weight: 0.5, status: 'confirmed',
  }))
}
function saveDurability(wants: boolean, weight: number) {
  savePreference(newPreference({
    category: 'quality', key: 'quality.durability', label: 'Wants durable build', value: wants,
    source: 'quiz', confidence: 1, weight, status: 'confirmed',
  }))
}
function saveFunctionality(kind: string) {
  const key = `functionality.${kind === 'spacious' ? 'spacious' : kind}`
  savePreference(newPreference({
    category: 'functionality', key, label: `Prefers ${kind}`, value: true,
    source: 'quiz', confidence: 1, weight: 0.7, status: 'confirmed',
  }))
}

function personalityLabel(): string {
  const style = localStorage.getItem('tastepass.quiz.style') ?? 'Explorer'
  const map: Record<string, string> = {
    minimalist: 'The Quiet Curator',
    sporty: 'The Momentum Seeker',
    classic: 'The Timeless Traditionalist',
    casual: 'The Easygoing Explorer',
    professional: 'The Polished Professional',
    trendy: 'The Style Scout',
  }
  return map[style] ?? 'The Curious Explorer'
}

export function OnboardingQuiz({ onComplete }: { onComplete: () => void }) {
  const { refresh } = useTastePass()
  const [step, setStep] = useState(0)
  const [answered, setAnswered] = useState(false)
  const current = steps[step]

  const advance = () => {
    setAnswered(false)
    if (step + 1 >= steps.length) {
      const label = personalityLabel()
      logEvent({ type: 'preference_update', label: 'Completed onboarding quiz' })
      // persist label marker for the personality function next session
      localStorage.setItem('tastepass.quiz.style', lastStyleChosen())
      refresh()
      onCompleteWith(label)
    } else {
      setStep(step + 1)
    }
  }

  const { completeOnboarding } = useTastePass()
  const onCompleteWith = (label: string) => {
    completeOnboarding(label)
    onComplete()
  }

  const choose = (option: QuizOption) => {
    option.apply()
    setAnswered(true)
    localStorage.setItem('tastepass.quiz.lastStyle', current.key === 'style' ? option.label : localStorage.getItem('tastepass.quiz.lastStyle') ?? '')
  }

  const lastStyleChosen = () => localStorage.getItem('tastepass.quiz.lastStyle')?.toLowerCase() ?? ''

  return (
    <GlassPanel className="mx-auto max-w-lg p-8">
      <div className="mb-6 flex gap-1.5">
        {steps.map((_, i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-lavender-400' : 'bg-lavender-100'}`} />
        ))}
      </div>
      <p className="text-xs font-medium uppercase tracking-wider text-ink-faint">Question {step + 1} of {steps.length} · about a minute</p>
      <motion.h2
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-2 font-display text-2xl font-semibold text-ink"
      >
        {current.question}
      </motion.h2>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {current.options.map((option) => (
          <button
            key={option.label}
            onClick={() => choose(option)}
            className={`rounded-2xl border p-4 text-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 ${
              answered
                ? 'border-lavender-200 bg-white/60'
                : 'border-lavender-200 bg-white/70 hover:-translate-y-0.5 hover:border-lavender-300 hover:shadow-glass'
            }`}
          >
            <span className="block text-3xl">{option.icon}</span>
            <span className="mt-2 block text-sm font-medium text-ink">{option.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-7 flex justify-between">
        <GlassButton variant="ghost" onClick={advance}>
          {step + 1 >= steps.length ? 'Finish' : 'Skip'}
        </GlassButton>
        {answered && <GlassButton onClick={advance}>{step + 1 >= steps.length ? 'See my DNA ✨' : 'Next'}</GlassButton>}
      </div>
    </GlassPanel>
  )
}
