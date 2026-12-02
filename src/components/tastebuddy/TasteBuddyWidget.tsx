import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { ChatMessage, Product } from '../../types'
import { appendMessage, getMessages, newMessageId } from '../../services/chat'
import { respond } from '../../features/tastebuddy/engine'
import { marketplaceInfo } from '../../data/seedProducts'

const suggestions = [
  'What do you know about my preferences?',
  'Is this worth buying?',
  'Find something lighter',
  'Why is this a good match?',
]

export function TasteBuddyWidget({ product }: { product?: Product }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    getMessages().length > 0 ? getMessages() : [greeting()],
  )
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing, open])

  function greeting(): ChatMessage {
    const msg = {
      id: newMessageId(),
      role: 'assistant' as const,
      text: `Hi, I'm TasteBuddy! 🤖 Your shopping companion across the TastePass universe. Ask me about your preferences or any product — I always answer from your real Shopping DNA.`,
      timestamp: Date.now(),
    }
    return msg
  }

  const send = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || typing) return
    const userMsg: ChatMessage = { id: newMessageId(), role: 'user', text: trimmed, timestamp: Date.now(), contextProductId: product?.id }
    setMessages((prev) => [...prev, userMsg])
    appendMessage(userMsg)
    setInput('')
    setTyping(true)
    // brief thinking delay to feel alive
    setTimeout(() => {
      const reply = respond(trimmed, {
        product,
        marketplaceName: product ? marketplaceInfo[product.marketplace].name : undefined,
      })
      const botMsg: ChatMessage = { id: newMessageId(), role: 'assistant', text: reply, timestamp: Date.now(), contextProductId: product?.id }
      setMessages((prev) => [...prev, botMsg])
      appendMessage(botMsg)
      setTyping(false)
    }, 600)
  }

  return (
    <>
      {/* Floating mascot */}
      <motion.button
        onClick={() => setOpen(!open)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-5 right-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full border border-white/70 bg-gradient-to-br from-white/90 to-lavender-200/90 shadow-glass-lg backdrop-blur-xl transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender-500 sm:right-[27rem] sm:max-[920px]:right-5"
        aria-label={open ? 'Close TasteBuddy chat' : 'Open TasteBuddy chat'}
        aria-expanded={open}
        title="Chat with TasteBuddy"
      >
        <span className="text-2xl animate-float-slow">{open ? '✕' : '🤖'}</span>
        {!open && <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 animate-pulse-soft" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed bottom-24 right-5 z-[60] flex h-[520px] w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-white/60 bg-white/75 shadow-glass-lg backdrop-blur-2xl sm:right-[27rem] sm:max-[920px]:right-5"
            role="dialog"
            aria-label="TasteBuddy chat"
          >
            <div className="flex items-center gap-3 border-b border-lavender-100 bg-gradient-to-r from-lavender-100/80 to-pastel-pink/60 px-4 py-3">
              <span className="text-2xl">🤖</span>
              <div className="flex-1">
                <p className="text-sm font-semibold text-ink">TasteBuddy</p>
                <p className="text-[11px] text-ink-faint">
                  {product ? `Context: ${product.name}` : 'Context: your Shopping DNA'}
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${
                      m.role === 'user'
                        ? 'rounded-br-md bg-gradient-to-r from-lavender-500 to-lavender-400 text-white'
                        : 'rounded-bl-md border border-lavender-100 bg-white/90 text-ink'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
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
              <div className="flex flex-wrap gap-1.5 px-4 pb-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-lavender-200 bg-white/70 px-3 py-1 text-[11px] text-ink-soft transition hover:bg-lavender-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <form
              className="flex gap-2 border-t border-lavender-100 p-3"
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
                className="rounded-full bg-gradient-to-r from-lavender-500 to-lavender-400 px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:from-lavender-600 disabled:opacity-40"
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
