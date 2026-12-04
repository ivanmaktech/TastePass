import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import type { ChatMessage, Preference, Product } from '../../types'
import { appendMessage, getMessages, newMessageId } from '../../services/chat'
import { respond } from '../../features/tastebuddy/engine'
import type { ChatAction, ChatReply } from '../../features/tastebuddy/engine'
import { saveProposal } from '../../features/tastebuddy/engine'
import { getPreferences, getProfile, newPreference } from '../../services/store'
import { useTastePass } from '../../store/TastePassContext'
import { marketplaceInfo } from '../../data/seedProducts'

const suggestions = [
  'What do you know about my preferences?',
  'Is this worth buying?',
  'Find backpacks under $100',
  'I always prefer lightweight',
]

export function TasteBuddyWidget({ product: productProp }: { product?: Product }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    getMessages().length > 0 ? getMessages() : [greeting()],
  )
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { refresh, viewedProduct } = useTastePass()
  // Prefer the globally viewed product (set by any island's detail modal);
  // fall back to the explicitly passed prop.
  const product = viewedProduct ?? productProp
  // actions for the last assistant message (rendered under it)
  const [lastActions, setLastActions] = useState<ChatAction[]>([])
  const [handledProposal, setHandledProposal] = useState(false)

  function greeting(): ChatMessage {
    return {
      id: newMessageId(),
      role: 'assistant',
      text: `Hi, I'm TasteBuddy! 🤖 Your shopping companion across the TastePass universe. Ask me about your preferences or any product — I always answer from your real Shopping DNA.`,
      timestamp: Date.now(),
    }
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing, open, lastActions])

  const send = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || typing) return
    const userMsg: ChatMessage = { id: newMessageId(), role: 'user', text: trimmed, timestamp: Date.now(), contextProductId: product?.id }
    setMessages((prev) => [...prev, userMsg])
    appendMessage(userMsg)
    setInput('')
    setTyping(true)
    setLastActions([])
    setHandledProposal(false)
    void sendToBackend(trimmed)
  }

  /** Try the real TasteBuddy serverless API; fall back to the rule-based engine. */
  async function sendToBackend(trimmed: string) {
    let reply: ChatReply | null = null
    let hadError = false
    // Abort any still-pending request from a previous turn before sending.
    if (abortRef.current) {
      try { abortRef.current.abort() } catch { /* already aborted */ }
      abortRef.current = null
    }
    const controller = new AbortController()
    abortRef.current = controller
    // Client-side timeout: never wait longer than 15s before falling back.
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    try {
      const res = await fetch('/api/tastebuddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          userId: getProfile().id,
          shoppingDNA: {
            userId: getProfile().id,
            preferences: getPreferences().map((p) => ({
              id: p.id,
              user_id: p.userId,
              category: p.category.charAt(0).toUpperCase() + p.category.slice(1),
              preference_key: p.key,
              value: String(p.value),
              preference_type: p.status === 'confirmed' && p.source !== 'feedback' ? 'explicit' : 'inferred',
              source: p.source,
              confidence: p.confidence,
              priority_weight: p.weight,
              reason: p.reason ?? null,
              created_at: new Date(p.createdAt).toISOString(),
              updated_at: new Date(p.updatedAt).toISOString(),
            })),
            explicitPreferences: [],
            inferredPreferences: [],
            shoppingPersonality: getProfile().personalityLabel ?? null,
            completeness: 0,
          },
          currentProduct: product
            ? {
                id: product.id,
                title: product.name,
                brand: product.brand,
                price: product.price,
                style: product.attributes.style ?? null,
                colour: product.attributes.colour ?? null,
                weight_grams: product.attributes.weightKg != null ? Math.round(product.attributes.weightKg * 1000) : null,
                material: product.attributes.material ?? null,
                durability_rating: product.attributes.durability ?? null,
                features: product.attributes.features ?? [],
              }
            : null,
          marketplace: product ? marketplaceInfo[product.marketplace].name : null,
        }),
        signal: controller.signal,
      })
      if (!res.ok) {
        // HTTP 429 / 500 / 504 — show a clean error bubble, then fall back below.
        hadError = true
      } else {
        const data = (await res.json()) as {
          reply: string
          buddyState?: string
          proposedPreference?: {
            category: string
            preference_key: string
            value: string
            confidence: number
            reason: string
          } | null
        }
        const actions: ChatAction[] = []
        if (data.proposedPreference) {
          // AI-proposed permanent preference — confirmation required before saving.
          actions.push({
            type: 'proposal',
            proposal: {
              preference: newPreference({
                category: (data.proposedPreference.category.toLowerCase().replace('shopping behaviour', 'behaviour') as Preference['category']),
                key: data.proposedPreference.preference_key.includes('.')
                  ? data.proposedPreference.preference_key
                  : `${data.proposedPreference.category.toLowerCase()}.${data.proposedPreference.preference_key}`,
                label: data.proposedPreference.preference_key.replace(/[._]/g, ' '),
                value: data.proposedPreference.value,
                source: 'conversation',
                confidence: data.proposedPreference.confidence,
                weight: 0.8,
                reason: data.proposedPreference.reason,
                status: 'pending',
              }),
            },
          })
        }
        reply = { text: data.reply, actions }
      }
    } catch {
      // Network failure, timeout (abort), or offline — fall back to local engine.
      hadError = true
    } finally {
      // ALWAYS clean up: release the reader lock / abort controller refs.
      clearTimeout(timeoutId)
      abortRef.current = null
    }
    if (!reply) {
      // Local rule-based fallback keeps the rich actions (product cards, navigation).
      reply = respond(trimmed, {
        product,
        marketplaceName: product ? marketplaceInfo[product.marketplace].name : undefined,
      })
      if (hadError && !product) {
        reply.text = 'I had trouble reaching the AI service just now, so here\'s my offline take:\n\n' + reply.text
      }
    } else if (hadError) {
      reply.text = '(reconnected after a slow AI response)\n\n' + reply.text
    }
    const botMsg: ChatMessage = { id: newMessageId(), role: 'assistant', text: reply.text, timestamp: Date.now(), contextProductId: product?.id }
    setMessages((prev) => [...prev, botMsg])
    appendMessage(botMsg)
    setLastActions(reply.actions ?? [])
    setTyping(false)
  }

  const acceptProposal = () => {
    const proposal = lastActions.find((a) => a.type === 'proposal')?.proposal
    if (!proposal) return
    saveProposal({ ...proposal.preference, status: 'pending' })
    refresh()
    setHandledProposal(true)
    const note: ChatMessage = {
      id: newMessageId(),
      role: 'assistant',
      text: `Saved as a learned preference ✅ It's pending confirmation — you can review it in the Discovery Garden. Scores across both marketplaces now reflect it.`,
      timestamp: Date.now(),
    }
    setMessages((prev) => [...prev, note])
    appendMessage(note)
    setLastActions([])
  }

  const rejectProposal = () => {
    setHandledProposal(true)
    const note: ChatMessage = {
      id: newMessageId(),
      role: 'assistant',
      text: `No problem — I won't save that. 🙅`,
      timestamp: Date.now(),
    }
    setMessages((prev) => [...prev, note])
    appendMessage(note)
    setLastActions([])
  }

  return (
    <>
      {/* Floating mascot */}
      <motion.button
        onClick={() => setOpen(!open)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-5 right-5 z-[60] flex h-16 w-16 items-center justify-center rounded-full border border-white/70 bg-gradient-to-br from-white/90 to-lavender-200/90 shadow-glass-lg backdrop-blur-sm transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 sm:right-[27rem] sm:max-[920px]:right-5 max-md:h-14 max-md:w-14 max-md:bottom-3 max-md:right-3 max-md:z-[65]"
        aria-label={open ? 'Close TasteBuddy chat' : 'Open TasteBuddy chat'}
        aria-expanded={open}
        title="Chat with TasteBuddy"
      >
        <span className="text-3xl animate-float-slow">{open ? '✕' : '🤖'}</span>
        {!open && <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 animate-pulse-soft" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed bottom-24 right-5 z-[60] flex h-[560px] w-[min(92vw,540px)] min-w-[420px] max-md:w-auto max-md:max-w-none max-md:min-w-0 flex-col overflow-hidden rounded-3xl border border-white/60 shadow-glass-lg sm:right-[27rem] sm:max-[920px]:right-5"
            role="dialog"
            aria-label="TasteBuddy chat"
          >
            <div className="flex items-center gap-3 border-b border-lavender-100 bg-gradient-to-r from-lavender-100/80 to-pastel-pink/60 px-4 py-3 max-md:w-full max-md:min-w-0">
              <span className="text-3xl">🤖</span>
              <div className="flex-1">
                <p className="text-base font-semibold text-ink">TasteBuddy</p>
                <p className="text-xs text-ink-faint">
                  {product ? `Context: ${product.name}` : 'Context: your Shopping DNA'}
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden px-4 py-3 max-md:w-full max-md:min-w-0">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm ${
                      m.role === 'user'
                        ? 'rounded-br-md bg-gradient-to-r from-lavender-500 to-lavender-400 text-white'
                        : 'rounded-bl-md border border-lavender-100 bg-white/90 text-ink'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {/* actions under the latest assistant message */}
              {lastActions.map((action, i) => {
                if (action.type === 'product' && action.products) {
                  return (
                    <div key={i} className="flex flex-wrap gap-2">
                      {action.products.map((p) => (
                        <a
                          key={p.id}
                          href={`/marketplace?product=${p.id}`}
                          onClick={(e) => {
                            e.preventDefault()
                            setOpen(false)
                            navigate('/marketplace')
                          }}
                          className="w-full rounded-2xl border border-lavender-100 bg-white/95 p-3.5 shadow-glass transition hover:border-lavender-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-lavender-100 to-pastel-blue text-xl">{p.image}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-ink">{p.name}</span>
                              <span className="block text-xs text-ink-faint">
                                ${p.price} · {p.marketplace === 'aurora' ? 'Aurora' : 'Nova'}
                              </span>
                            </span>
                            <span className="text-lavender-400">→</span>
                          </div>
                        </a>
                      ))}
                    </div>
                  )
                }
                if (action.type === 'proposal' && !handledProposal) {
                  return (
                    <div key={i} className="rounded-2xl border border-lavender-200 bg-lavender-50/90 p-3">
                      <p className="text-xs font-semibold text-ink">🤖 Save to Shopping DNA?</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {action.proposal!.preference.label} — applies across both marketplaces
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={acceptProposal}
                          className="rounded-full bg-gradient-to-r from-emerald-400 to-emerald-300 px-3.5 py-1.5 text-xs font-semibold text-white shadow-glow focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                        >
                          ✓ Save it
                        </button>
                        <button
                          onClick={rejectProposal}
                          className="rounded-full border border-lavender-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-ink-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
                        >
                          ✕ No thanks
                        </button>
                      </div>
                    </div>
                  )
                }
                if (action.type === 'navigate') {
                  return (
                    <button
                      key={i}
                      onClick={() => {
                        setOpen(false)
                        navigate(action.navigateTo ?? '/')
                      }}
                      className="w-full rounded-2xl border border-lavender-100 bg-white/95 px-3.5 py-2.5 text-xs font-semibold text-lavender-600 shadow-glass transition hover:border-lavender-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-400"
                    >
                      Go to Marketplace Realm →
                    </button>
                  )
                }
                return null
              })}

              {typing && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md border border-lavender-100 bg-white/90 px-4 py-3">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-lavender-400 [animation-delay:0ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-lavender-400 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-lavender-400 [animation-delay:300ms]" />
                    </span>
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {messages.length <= 1 && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-2 max-md:w-full max-md:min-w-0">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-lavender-200 bg-white/70 px-3 py-1.5 text-xs text-ink-soft transition hover:bg-lavender-50 max-w-full"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <form
              className="flex gap-2 border-t border-lavender-100 p-3 max-md:w-full max-md:min-w-0"
              onSubmit={(e) => {
                e.preventDefault()
                send(input)
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask TasteBuddy…"
                aria-label="Message TasteBuddy"
                className="flex-1 rounded-full border border-lavender-200 bg-white/90 px-4 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-lavender-400"
              />
              <button
                type="submit"
                disabled={!input.trim() || typing}
                className="rounded-full bg-gradient-to-r from-lavender-500 to-lavender-400 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:from-lavender-600 disabled:opacity-40"
                aria-label="Send message"
              >
                ➤
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
