import type { ChatMessage } from '../types'

// Chat persistence helpers (kept small so the widget stays readable).

const KEY = 'tastepass.messages'

export function getMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as ChatMessage[]) : []
  } catch {
    return []
  }
}

export function appendMessage(message: ChatMessage) {
  const all = getMessages()
  all.push(message)
  localStorage.setItem(KEY, JSON.stringify(all.slice(-100)))
}

export function clearMessages() {
  localStorage.removeItem(KEY)
}

export function newMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}
