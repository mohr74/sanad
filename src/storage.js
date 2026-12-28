const STORAGE_PREFIX = 'sanad-conversations-v1'

function storageKey(owner) {
  return `${STORAGE_PREFIX}:${owner || 'guest'}`
}

function isValidConversation(item) {
  return item
    && typeof item.id === 'string'
    && Array.isArray(item.messages)
    && typeof item.title === 'string'
}

export function loadLocalConversations(owner) {
  try {
    const raw = localStorage.getItem(storageKey(owner))
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isValidConversation) : []
  } catch {
    return []
  }
}

export function saveLocalConversations(owner, conversations) {
  if (typeof localStorage === 'undefined') return
  let list = conversations.filter(isValidConversation).slice(0, 30)
  const key = storageKey(owner)
  while (list.length >= 0) {
    try {
      localStorage.setItem(key, JSON.stringify(list))
      return
    } catch {
      if (!list.length) return
      // Storage is full: drop the oldest conversation and try again.
      list = list.slice(0, -1)
    }
  }
}

export function randomId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
