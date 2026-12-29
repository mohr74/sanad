import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './supabase'
import { loadLocalConversations, randomId, saveLocalConversations } from './storage'
import { composeAnswerText, smallTalkReply } from './lib/conversation'
import './App.css'

const logoUrl = `${import.meta.env.BASE_URL}sanad-logo.jpg`
const redirectUrl = `${window.location.origin}${window.location.pathname}`

const COMPACT_QUERY = '(max-width: 900px), (max-width: 1024px) and (orientation: portrait)'

function Svg({ size = 18, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

const PanelIcon = ({ size }) => (
  <Svg size={size}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M9 4v16" />
  </Svg>
)
const PlusIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
const SearchIcon = ({ size }) => (
  <Svg size={size}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
)
const TrashIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M10 11v6M14 11v6" />
  </Svg>
)
const ArrowUpIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Svg>
)
const SparkIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3 5.3 18.7" strokeWidth="2.4" />
  </Svg>
)
const SunIcon = ({ size }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
)
const MoonIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
  </Svg>
)
const CloseIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
)
const LogoutIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />
  </Svg>
)
const LoginIcon = ({ size }) => (
  <Svg size={size}>
    <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M15 8l4 4-4 4M19 12H9" />
  </Svg>
)

const strings = {
  ar: {
    newChat: 'محادثة جديدة',
    welcome: 'أهلًا بك في',
    greeting: 'أهلًا بك في Sanad AI',
    copy: 'مساحة هادئة للسؤال والتأمل، تستند إلى آيات القرآن الكريم والأحاديث الصحيحة.',
    recents: 'الأخيرة',
    searchChats: 'ابحث في المحادثات',
    searchEmpty: 'لا توجد محادثات مطابقة.',
    collapseSidebar: 'إخفاء القائمة الجانبية',
    expandSidebar: 'إظهار القائمة الجانبية',
    searchScope: 'القرآن والحديث',
    guestName: 'زائر',
    prompt1: 'السكينة وقت الضيق',
    prompt2: 'آيات وأحاديث عن الصبر',
    prompt3: 'تفسير آية الكرسي',
    placeholder: 'كيف أساعدك اليوم؟',
    send: 'إرسال',
    loadingSources: 'جارٍ تجهيز المصادر...',
    ready: 'جاهز',
    searching: 'جارٍ البحث...',
    searchFailed: 'تعذّر البحث',
    loadFailed: 'تعذّر تحميل المصادر.',
    retry: 'إعادة المحاولة',
    history: 'المحادثات',
    login: 'تسجيل الدخول',
    logout: 'تسجيل الخروج',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    savedFailure: 'تعذّر حفظ المحادثة في السحابة.',
    historyFailure: 'تعذّر تحميل سجل المحادثات.',
    saved: 'تم حفظ المحادثة',
    savedLocally: 'تم الحفظ على هذا الجهاز',
    saveInAccount: 'تُحفظ محادثاتك في حسابك، ولا يطّلع عليها سواك.',
    signIn: 'دخول',
    signUp: 'إنشاء حساب',
    noAccount: 'ليس لديك حساب؟ إنشاء حساب',
    hasAccount: 'لديك حساب؟ تسجيل الدخول',
    authRequired: 'سجّل الدخول لحفظ المحادثات ومزامنتها بين أجهزتك.',
    confirmEmail: 'أرسلنا رابط تأكيد إلى بريدك. افتح الرابط ثم سجّل الدخول.',
    resend: 'إعادة إرسال رابط التأكيد',
    resendSent: 'تم إرسال رابط التأكيد مرة أخرى.',
    pleaseWait: 'لحظة...',
    invalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    emailNotConfirmed: 'لم يتم تأكيد بريدك بعد. افتح رابط التأكيد المرسل إليك أو أعد إرساله.',
    emailExists: 'يوجد حساب بهذا البريد بالفعل. جرّب تسجيل الدخول.',
    weakPassword: 'كلمة المرور قصيرة جدًا. استخدم ٦ أحرف على الأقل.',
    rateLimited: 'محاولات كثيرة خلال وقت قصير. انتظر قليلًا ثم أعد المحاولة.',
    signupDisabled: 'تسجيل الدخول بالبريد غير مفعّل حاليًا في إعدادات Supabase.',
    genericAuthError: 'تعذّر إكمال العملية. تحقق من الاتصال وأعد المحاولة.',
    cloudOffNote: 'المزامنة السحابية غير مفعّلة بعد؛ محادثاتك محفوظة على هذا الجهاز.',
    guestHistoryNote: 'محادثاتك محفوظة على هذا الجهاز فقط. سجّل الدخول لحفظ الجديد ومزامنته بين أجهزتك.',
    noHistory: 'لا توجد محادثات بعد.',
    deleteChat: 'حذف المحادثة',
    more: 'عرض المزيد',
    close: 'إغلاق',
    dark: 'داكن',
    light: 'فاتح',
    arLabel: 'عربي',
    enLabel: 'English',
    disclaimer: 'Sanad AI أداة للاستذكار، وليست فتوى.',
  },
  en: {
    newChat: 'New chat',
    welcome: 'Welcome to',
    greeting: 'Welcome to Sanad AI',
    copy: 'A calm space for questions and reflection, based on Quranic verses and authentic hadith.',
    recents: 'Recents',
    searchChats: 'Search chats',
    searchEmpty: 'No matching chats.',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    searchScope: 'Quran & Hadith',
    guestName: 'Guest',
    prompt1: 'Peace in times of distress',
    prompt2: 'Verses and hadith about patience',
    prompt3: 'Explaining Ayat al-Kursi',
    placeholder: 'How can I help you today?',
    send: 'Send',
    loadingSources: 'Preparing sources...',
    ready: 'Ready',
    searching: 'Searching...',
    searchFailed: 'Search failed',
    loadFailed: 'Could not load the sources.',
    retry: 'Retry',
    history: 'Chats',
    login: 'Sign in',
    logout: 'Sign out',
    email: 'Email',
    password: 'Password',
    savedFailure: 'Could not save this chat to the cloud.',
    historyFailure: 'Could not load chat history.',
    saved: 'Chat saved',
    savedLocally: 'Saved on this device',
    saveInAccount: 'Your chats are saved to your account and are private to you.',
    signIn: 'Sign in',
    signUp: 'Create account',
    noAccount: 'No account? Create one',
    hasAccount: 'Already have an account? Sign in',
    authRequired: 'Sign in to save and sync your chats across devices.',
    confirmEmail: 'We sent a confirmation link to your email. Open it, then sign in.',
    resend: 'Resend confirmation link',
    resendSent: 'The confirmation link was sent again.',
    pleaseWait: 'Please wait...',
    invalidCredentials: 'Incorrect email or password.',
    emailNotConfirmed: 'Your email is not confirmed yet. Open the confirmation link or request a new one.',
    emailExists: 'An account with this email already exists. Try signing in.',
    weakPassword: 'That password is too short. Use at least 6 characters.',
    rateLimited: 'Too many attempts. Wait a moment and try again.',
    signupDisabled: 'Email sign-in is currently disabled in the Supabase settings.',
    genericAuthError: 'Something went wrong. Check your connection and try again.',
    cloudOffNote: 'Cloud sync is not active yet; your chats are saved on this device.',
    guestHistoryNote: 'Your chats are saved on this device only. Sign in to save new chats and sync across devices.',
    noHistory: 'No chats yet.',
    deleteChat: 'Delete chat',
    more: 'Show more',
    close: 'Close',
    dark: 'Dark',
    light: 'Light',
    arLabel: 'العربية',
    enLabel: 'English',
    disclaimer: 'Sanad AI is a tool for remembrance, not a fatwa.',
  },
}

const promptQueries = {
  ar: {
    prompt1: 'أبحث عن آيات وأحاديث عن السكينة وقت الضيق',
    prompt2: 'ما الآيات والأحاديث عن الصبر؟',
    prompt3: 'أريد تفسير آية الكرسي',
  },
  en: {
    prompt1: 'Quran and hadith about peace during distress',
    prompt2: 'Verses and hadith about patience',
    prompt3: 'Help me understand Ayat al-Kursi',
  },
}

function isRuling(text) {
  return /(حلال|حرام|حكم|واجب|سنة|مباح|يجوز|لا يجوز|هل.*صلاة|هل.*صيام|ruling|halal|haram)/iu.test(text)
}

function buildAnswer(results, query, lang, meta) {
  const quranCard = results.find((item) => item.type === 'quran')
  const hadithCard = results.find((item) => item.type === 'hadith')
  const cards = [quranCard, hadithCard]
    .filter(Boolean)
    .sort((a, b) => results.indexOf(a) - results.indexOf(b))
  if (!cards.length) {
    return {
      role: 'assistant',
      cards: [],
      extras: [],
      text: composeAnswerText(query, lang, { hasResults: false, isRuling: false }),
    }
  }
  const shown = new Set(cards)
  const extras = results.filter((item) => !shown.has(item))
  const isRul = isRuling(query)
  const text = composeAnswerText(query, lang, { hasResults: true, isRuling: isRul })
  return { role: 'assistant', cards, extras, text, meta: meta || {} }
}

function buildConversationContext(messages, lang = 'ar') {
  const msgList = messages || []
  const recent = msgList
    .filter((m) => m && m.role === 'user')
    .slice(-3)
    .map((m) => m.text || '')
    .join(' | ')

  const context = {
    prevQuery: recent || '',
    hasPreviousSearch: recent !== '',
    lang
  }

  // Detect if last query was a follow-up word
  const lastQuery = recent.split('|').pop()?.trim() || ''
  const followupArabic = ['المزيد', 'تاني', 'وضح', 'مش فاهم']
  const followupEnglish = ['more', 'explain', 'again', 'clarify']
  context.isFollowUp = followupArabic.some((w) => lastQuery.includes(w)) ||
                       followupEnglish.some((w) => lastQuery.toLowerCase().includes(w))

  // Detect pronouns
  const pronounPattern = /^(ana|anti|hu|hi|na|ni)\s/i
  context.hasPronoun = pronounPattern.test(lastQuery)

  return context
}

function isMissingTableError(error) {
  if (!error) return false
  const code = error.code || ''
  const message = error.message || ''
  return code === 'PGRST205' || code === '42P01' || /could not find the table|relation .* does not exist/iu.test(message)
}

function describeAuthError(error, t) {
  const code = error?.code || ''
  const raw = error?.message || ''
  const message = raw.toLowerCase()
  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return { message: t.invalidCredentials }
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return { message: t.emailNotConfirmed, needsConfirm: true }
  }
  if (code === 'user_already_exists' || code === 'email_exists' || message.includes('already registered') || message.includes('already been registered')) {
    return { message: t.emailExists }
  }
  if (code === 'weak_password' || message.includes('password should be at least') || message.includes('password is too weak')) {
    return { message: t.weakPassword }
  }
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || message.includes('rate limit') || message.includes('too many')) {
    return { message: t.rateLimited }
  }
  if (code === 'email_provider_disabled' || code === 'signup_disabled' || message.includes('email logins are disabled') || message.includes('signups not allowed') || message.includes('provider is not enabled')) {
    return { message: t.signupDisabled }
  }
  return { message: raw || t.genericAuthError }
}

function readStorage(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Ignore storage failures (private mode, quota, ...).
  }
}

function initialLanguage() {
  return readStorage('sanad-language') || (navigator.language?.toLowerCase?.().startsWith('ar') ? 'ar' : 'en')
}

function initialTheme() {
  return readStorage('sanad-theme') || 'dark'
}

function normalizeRows(rows) {
  return (rows || [])
    .filter((row) => row && typeof row.id === 'string' && Array.isArray(row.messages))
    .map((row) => ({
      id: row.id,
      user_id: row.user_id ?? null,
      title: row.title || (row.messages.find((message) => message.role === 'user')?.text || '').slice(0, 80) || '—',
      messages: row.messages,
      updated_at: row.updated_at || new Date().toISOString(),
    }))
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 30)
}

function mergeConversations(first, second) {
  const byId = new Map()
  for (const row of [...normalizeRows(first), ...normalizeRows(second)]) {
    const existing = byId.get(row.id)
    if (!existing || new Date(row.updated_at).getTime() > new Date(existing.updated_at).getTime()) {
      byId.set(row.id, row)
    }
  }
  return [...byId.values()]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 30)
}

function App() {
  const [language, setLanguage] = useState(initialLanguage)
  const [theme, setTheme] = useState(initialTheme)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [status, setStatus] = useState({ key: 'loadingSources' })
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [user, setUser] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [authNeedsConfirm, setAuthNeedsConfirm] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [conversations, setConversations] = useState([])
  const [activeConversationId, setActiveConversationId] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyQuery, setHistoryQuery] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => readStorage('sanad-sidebar') === 'collapsed')
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches)
  const [cloudState, setCloudState] = useState('unknown')

  const workerRef = useRef(null)
  const readyRef = useRef(false)
  const mainRef = useRef(null)
  const activeConversationRef = useRef(null)
  const messagesRef = useRef([])
  const conversationsRef = useRef([])
  const saveQueueRef = useRef(Promise.resolve())
  const userRef = useRef(null)
  const cloudStateRef = useRef('unknown')
  const ownerRef = useRef(null)
  const requestIdRef = useRef(0)
  const languageRef = useRef(language)

  const t = strings[language] || strings.ar

  useEffect(() => {
    languageRef.current = language
  }, [language])

  const updateCloudState = useCallback((next) => {
    cloudStateRef.current = next
    setCloudState(next)
  }, [])

  const updateMessages = useCallback((nextMessages) => {
    messagesRef.current = nextMessages
    setMessages(nextMessages)
  }, [])

  const idleStatus = useCallback(() => ({ key: readyRef.current ? 'ready' : 'loadingSources' }), [])

  const clearChatView = useCallback(() => {
    requestIdRef.current += 1
    messagesRef.current = []
    activeConversationRef.current = null
    setMessages([])
    setActiveConversationId(null)
    setInput('')
    setBusy(false)
    setHistoryOpen(false)
    setStatus(idleStatus())
  }, [idleStatus])

  const persistConversation = useCallback((nextMessages) => {
    if (!nextMessages.length) return
    const currentUser = userRef.current
    const owner = currentUser?.id || 'guest'
    const conversationId = activeConversationRef.current || randomId()
    if (!activeConversationRef.current) {
      activeConversationRef.current = conversationId
      setActiveConversationId(conversationId)
    }

    const titleMessage = nextMessages.find((message) => message.role === 'user')
    const fallbackTitle = languageRef.current === 'ar' ? 'محادثة جديدة' : 'New chat'
    const record = {
      id: conversationId,
      user_id: currentUser?.id || null,
      title: (titleMessage?.text || fallbackTitle).slice(0, 80),
      messages: nextMessages,
      updated_at: new Date().toISOString(),
    }

    const nextList = [record, ...conversationsRef.current.filter((item) => item.id !== conversationId)].slice(0, 30)
    conversationsRef.current = nextList
    setConversations(nextList)
    saveLocalConversations(owner, nextList)

    if (!currentUser || cloudStateRef.current !== 'ready') {
      setStatus({ key: 'savedLocally' })
      return
    }

    saveQueueRef.current = saveQueueRef.current
      .then(async () => {
        const payload = {
          id: record.id,
          user_id: currentUser.id,
          title: record.title,
          messages: record.messages,
          updated_at: record.updated_at,
        }
        const { error } = await supabase.from('conversations').upsert(payload)
        if (error) throw error
        if (activeConversationRef.current === conversationId) setStatus({ key: 'saved' })
      })
      .catch((error) => {
        if (isMissingTableError(error)) {
          updateCloudState('missing')
          setStatus({ key: 'savedLocally' })
        } else {
          setStatus({ key: 'savedFailure', detail: error?.message || '' })
        }
      })
  }, [updateCloudState])

  // Theme and language are reflected on <html> so direction and colors follow the UI language.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#262624' : '#faf9f5')
    writeStorage('sanad-theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    writeStorage('sanad-language', language)
  }, [language])

  // Local search worker: starts once and stays ready; no model downloads.
  useEffect(() => {
    const query = window.matchMedia(COMPACT_QUERY)
    const onChange = () => {
      setCompact(query.matches)
      if (!query.matches) setHistoryOpen(false)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    writeStorage('sanad-sidebar', sidebarCollapsed ? 'collapsed' : 'open')
  }, [sidebarCollapsed])

  useEffect(() => {
    const worker = new Worker(new URL('./workers/search.worker.js', import.meta.url), { type: 'module' })
    workerRef.current = worker

    worker.onmessage = (event) => {
      const data = event.data || {}
      if (data.type === 'ready') {
        readyRef.current = true
        setReady(true)
        setStatus({ key: 'ready' })
      }
      if (data.type === 'error') {
        setBusy(false)
        if (!readyRef.current) {
          setStatus({ key: 'loadFailed' })
        } else {
          setStatus({ key: 'searchFailed', detail: data.message || '' })
        }
      }
      if (data.type === 'results') {
        if (data.requestId !== requestIdRef.current) return
        setBusy(false)
        const answer = buildAnswer(data.results || [], data.query, data.lang || languageRef.current)
        const next = [...messagesRef.current, answer]
        updateMessages(next)
        persistConversation(next)
      }
    }
    worker.onerror = (event) => {
      setBusy(false)
      if (!readyRef.current) {
        setStatus({ key: 'loadFailed' })
      } else {
        setStatus({ key: 'searchFailed', detail: event.message || '' })
      }
    }
    worker.postMessage({ type: 'init' })
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [persistConversation, updateMessages])

  const syncWithCloud = useCallback(async (currentUser) => {
    const { data, error } = await supabase
      .from('conversations')
      .select('id,user_id,title,messages,updated_at')
      .eq('user_id', currentUser.id)
      .order('updated_at', { ascending: false })
      .limit(30)

    if (userRef.current?.id !== currentUser.id) return
    if (error) {
      if (isMissingTableError(error)) {
        updateCloudState('missing')
      } else {
        updateCloudState('error')
        setStatus({ key: 'historyFailure', detail: error.message || '' })
      }
      return
    }

    updateCloudState('ready')
    const local = loadLocalConversations(currentUser.id)
    const remote = normalizeRows(data)
    const merged = mergeConversations(local, remote)
    conversationsRef.current = merged
    setConversations(merged)
    saveLocalConversations(currentUser.id, merged)

    const remoteById = new Map(remote.map((row) => [row.id, row]))
    const toUpload = merged
      .filter((row) => {
        const cloudRow = remoteById.get(row.id)
        return !cloudRow || new Date(row.updated_at).getTime() > new Date(cloudRow.updated_at).getTime()
      })
      .map(({ id, title, messages: rowMessages, updated_at }) => ({
        id,
        user_id: currentUser.id,
        title,
        messages: rowMessages,
        updated_at,
      }))

    if (toUpload.length) {
      const { error: uploadError } = await supabase.from('conversations').upsert(toUpload)
      if (uploadError && isMissingTableError(uploadError)) {
        updateCloudState('missing')
      }
    }
  }, [updateCloudState])

  // Restore the session and keep user + chat history in sync with Supabase auth.
  useEffect(() => {
    let active = true

    const applyUser = (currentUser) => {
      if (!active) return
      const ownerKey = currentUser?.id || 'guest'
      userRef.current = currentUser
      setUser(currentUser)

      if (ownerRef.current === ownerKey) return
      ownerRef.current = ownerKey

      clearChatView()
      updateCloudState('unknown')
      if (currentUser) {
        const local = normalizeRows(loadLocalConversations(currentUser.id))
        conversationsRef.current = local
        setConversations(local)
        void syncWithCloud(currentUser)
      } else {
        const guest = normalizeRows(loadLocalConversations('guest'))
        conversationsRef.current = guest
        setConversations(guest)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      applyUser(data.session?.user || null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUser(session?.user || null)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [clearChatView, syncWithCloud, updateCloudState])

  // Keep the latest answer visible when a conversation grows.
  useEffect(() => {
    if (!messages.length) return
    const container = mainRef.current
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!authOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setAuthOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [authOpen])

  useEffect(() => {
    if (!historyOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setHistoryOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [historyOpen])

  const openAuth = (mode = 'login') => {
    setAuthMode(mode)
    setAuthError('')
    setAuthNotice('')
    setAuthNeedsConfirm(false)
    setAuthOpen(true)
  }

  const closeAuth = () => {
    setAuthOpen(false)
    setAuthError('')
    setAuthNotice('')
    setAuthNeedsConfirm(false)
  }

  const send = (event) => {
    event.preventDefault()
    const query = input.trim()
    if (!query || !ready || busy) return
    const lang = languageRef.current
    
    // Build conversation context from recent messages for pronoun resolution and follow-up
    const conversationContext = buildConversationContext(messagesRef.current, lang)
    
    const withUser = [{ role: 'user', text: query }]
    setInput('')

    // Greetings and gentle small talk are answered directly, without searching the corpus.
    const smallTalk = smallTalkReply(query, lang)
    if (smallTalk) {
      const nextMessages = [...withUser, { role: 'assistant', cards: [], extras: [], text: smallTalk }]
      updateMessages(nextMessages)
      persistConversation(nextMessages)
      setStatus(idleStatus())
      return
    }

    setBusy(true)
    updateMessages(withUser)
    persistConversation(withUser)
    setStatus({ key: 'searching' })
    requestIdRef.current += 1
    workerRef.current?.postMessage({
      type: 'search',
      query,
      requestId: requestIdRef.current,
      lang,
      context: conversationContext
    })
  }

  const startNewChat = () => {
    clearChatView()
  }

  const openConversation = (conversation) => {
    requestIdRef.current += 1
    setBusy(false)
    const nextMessages = Array.isArray(conversation.messages) ? conversation.messages : []
    activeConversationRef.current = conversation.id
    setActiveConversationId(conversation.id)
    updateMessages(nextMessages)
    setHistoryOpen(false)
    setStatus(idleStatus())
  }

  const showMore = (messageIndex) => {
    const next = messagesRef.current.map((message, index) => {
      if (index !== messageIndex || !message.extras?.length) return message
      const reveal = message.extras.slice(0, 2)
      return {
        ...message,
        cards: [...(message.cards || []), ...reveal],
        extras: message.extras.slice(2),
      }
    })
    updateMessages(next)
    persistConversation(next)
  }

  const deleteConversation = async (conversation) => {
    const currentUser = userRef.current
    const owner = currentUser?.id || 'guest'
    const nextList = conversationsRef.current.filter((item) => item.id !== conversation.id)
    conversationsRef.current = nextList
    setConversations(nextList)
    saveLocalConversations(owner, nextList)
    if (activeConversationRef.current === conversation.id) clearChatView()
    if (currentUser && cloudStateRef.current === 'ready') {
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversation.id)
        .eq('user_id', currentUser.id)
      if (error && isMissingTableError(error)) updateCloudState('missing')
    }
  }

  const applyAuthError = (error) => {
    const { message, needsConfirm } = describeAuthError(error, t)
    setAuthError(message)
    setAuthNeedsConfirm(Boolean(needsConfirm))
  }

  const handleAuth = async (event) => {
    event.preventDefault()
    if (authBusy) return
    setAuthBusy(true)
    setAuthError('')
    setAuthNotice('')
    setAuthNeedsConfirm(false)
    const emailValue = email.trim()

    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: emailValue, password })
        if (error) {
          applyAuthError(error)
        } else {
          setPassword('')
          closeAuth()
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: emailValue,
          password,
          options: { emailRedirectTo: redirectUrl },
        })
        if (error) {
          applyAuthError(error)
        } else if (data.session) {
          setPassword('')
          closeAuth()
        } else if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setAuthError(t.emailExists)
        } else {
          setAuthNotice(t.confirmEmail)
        }
      }
    } catch (error) {
      setAuthError(error?.message || t.genericAuthError)
    } finally {
      setAuthBusy(false)
    }
  }

  const resendConfirmation = async () => {
    if (authBusy || !email.trim()) return
    setAuthBusy(true)
    setAuthError('')
    setAuthNotice('')
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: redirectUrl },
      })
      if (error) {
        applyAuthError(error)
      } else {
        setAuthNeedsConfirm(false)
        setAuthNotice(t.resendSent)
      }
    } catch (error) {
      setAuthError(error?.message || t.genericAuthError)
    } finally {
      setAuthBusy(false)
    }
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch {
      // Even if the network call fails, clear the local view.
      userRef.current = null
      ownerRef.current = 'guest'
      setUser(null)
      clearChatView()
    }
  }

  const selectPrompt = (promptKey) => {
    setInput(promptQueries[language][promptKey])
    requestAnimationFrame(() => document.querySelector('#question-input')?.focus())
  }

  const retryInit = () => {
    if (readyRef.current) return
    setStatus({ key: 'loadingSources' })
    workerRef.current?.postMessage({ type: 'init' })
  }

  const statusText = useMemo(() => {
    const base = t[status.key] || ''
    return status.detail ? `${base} (${status.detail})` : base
  }, [status, t])

  const statusIsError = ['searchFailed', 'loadFailed', 'savedFailure', 'historyFailure'].includes(status.key)

  const historyVisible = compact ? historyOpen : !sidebarCollapsed
  const toggleHistory = () => {
    if (compact) setHistoryOpen((open) => !open)
    else setSidebarCollapsed((collapsed) => !collapsed)
  }

  const filteredConversations = useMemo(() => {
    const query = historyQuery.trim().toLowerCase()
    if (!query) return conversations
    return conversations.filter((conversation) => (conversation.title || '').toLowerCase().includes(query))
  }, [conversations, historyQuery])

  const statusRow = (
    <div className={`status-row ${statusIsError ? 'error' : ''}`} role="status">
      {status.key === 'ready' && <span className="status-dot" aria-hidden="true" />}
      <span>{statusText}</span>
      {status.key === 'loadFailed' && (
        <button className="retry-button" type="button" onClick={retryInit}>{t.retry}</button>
      )}
    </div>
  )

  const composer = (
    <div className="composer-block">
      <form className="composer" onSubmit={send}>
        <input
          id="question-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t.placeholder}
          aria-label={language === 'ar' ? 'سؤال المستخدم' : 'User question'}
          disabled={!ready || busy}
          autoComplete="off"
        />
        <div className="composer-bar">
          <span className="composer-hint"><SparkIcon size={13} />{t.searchScope}</span>
          <button
            className="send-button"
            type="submit"
            disabled={!ready || busy || !input.trim()}
            aria-label={t.send}
            title={t.send}
          >
            <ArrowUpIcon size={18} />
          </button>
        </div>
      </form>
      <p className="disclaimer">{t.disclaimer}</p>
    </div>
  )

  return (
    <div className={`app ${!compact && sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {compact && historyOpen && (
        <button className="history-overlay" type="button" aria-label={t.close} onClick={() => setHistoryOpen(false)} />
      )}

      <aside id="history-panel" className={`history-panel ${compact && historyOpen ? 'open' : ''}`} aria-label={t.history}>
        <div className="history-head">
          <div className="brand sidebar-brand">
            <span className="brand-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
            <span className="brand-copy">
              <strong>Sanad AI</strong>
              <small>{language === 'ar' ? 'سند · القرآن والسنة' : 'Sanad · Quran and Sunnah'}</small>
            </span>
          </div>
          {!compact && (
            <button
              className="sidebar-collapse"
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title={t.collapseSidebar}
              aria-label={t.collapseSidebar}
            >
              <PanelIcon size={18} />
            </button>
          )}
        </div>

        <button className="history-new" type="button" onClick={startNewChat}>
          <PlusIcon size={16} />
          <span>{t.newChat}</span>
        </button>

        <label className="history-search">
          <SearchIcon size={15} />
          <input
            type="search"
            value={historyQuery}
            onChange={(event) => setHistoryQuery(event.target.value)}
            placeholder={t.searchChats}
            aria-label={t.searchChats}
          />
        </label>

        <div className="history-title">{t.recents}</div>

        <div className="history-list">
          {conversations.length === 0 ? (
            <p className="history-empty">{t.noHistory}</p>
          ) : filteredConversations.length === 0 ? (
            <p className="history-empty">{t.searchEmpty}</p>
          ) : (
            filteredConversations.map((conversation) => (
              <div
                className={`history-row ${conversation.id === activeConversationId ? 'active' : ''}`}
                key={conversation.id}
              >
                <button
                  className="history-item"
                  type="button"
                  title={conversation.title}
                  onClick={() => openConversation(conversation)}
                >
                  {conversation.title}
                </button>
                <button
                  className="history-delete"
                  type="button"
                  title={t.deleteChat}
                  aria-label={`${t.deleteChat}: ${conversation.title}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    void deleteConversation(conversation)
                  }}
                >
                  <TrashIcon size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="history-foot">
          {user ? (
            <>
              {cloudState === 'missing' && <p className="history-note">{t.cloudOffNote}</p>}
              {cloudState === 'error' && <p className="history-note error-note">{t.historyFailure}</p>}
              <div className="sidebar-account">
                <span className="avatar" aria-hidden="true">{(user.email || '?').trim().charAt(0).toUpperCase()}</span>
                <span className="history-email" title={user.email || ''}>{user.email}</span>
                <button className="account-action" type="button" onClick={signOut} title={t.logout} aria-label={t.logout}>
                  <LogoutIcon size={16} />
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="history-note">{t.guestHistoryNote}</p>
              <button
                className="history-signin"
                type="button"
                onClick={() => {
                  setHistoryOpen(false)
                  openAuth('login')
                }}
              >
                <LoginIcon size={15} />
                <span>{t.login}</span>
              </button>
            </>
          )}
        </div>
      </aside>

      <div className="app-main">
        <header>
          <div className="header-start">
            <button
              className="history-toggle"
              type="button"
              onClick={toggleHistory}
              title={historyVisible ? (compact ? t.close : t.collapseSidebar) : (compact ? t.history : t.expandSidebar)}
              aria-label={historyVisible ? (compact ? t.close : t.collapseSidebar) : (compact ? t.history : t.expandSidebar)}
              aria-controls="history-panel"
              aria-expanded={historyVisible}
            >
              {compact && historyOpen ? <CloseIcon size={18} /> : <PanelIcon size={18} />}
            </button>
            <div className="brand">
              <span className="brand-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
              <span className="brand-copy">
                <strong>Sanad AI</strong>
                <small>{language === 'ar' ? 'سند · القرآن والسنة' : 'Sanad · Quran and Sunnah'}</small>
              </span>
            </div>
          </div>
          <nav className="top-actions" aria-label={language === 'ar' ? 'أدوات سريعة' : 'Quick actions'}>
            <button
              className="icon-button"
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title={theme === 'dark' ? t.light : t.dark}
              aria-label={theme === 'dark' ? t.light : t.dark}
            >
              {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
            </button>
            <button
              className="language-button"
              type="button"
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              title={language === 'ar' ? t.enLabel : t.arLabel}
              aria-label={language === 'ar' ? t.enLabel : t.arLabel}
            >
              {language === 'ar' ? 'EN' : 'ع'}
            </button>
            {user ? (
              <button className="account-button" type="button" onClick={signOut} title={t.logout}>
                <LogoutIcon size={15} />
                <span>{t.logout}</span>
              </button>
            ) : (
              <button className="account-button" type="button" onClick={() => openAuth('login')} title={t.login}>
                <LoginIcon size={15} />
                <span>{t.signIn}</span>
              </button>
            )}
          </nav>
        </header>

        <main ref={mainRef}>
          <div className={`conversation ${messages.length ? 'has-messages' : 'is-empty'}`}>
            {messages.length === 0 ? (
              <section className="welcome">
                <h1 className="greeting">
                  <span className="greeting-mark" aria-hidden="true"><SparkIcon size={30} /></span>
                  <span>{t.greeting}</span>
                </h1>
                <p className="welcome-copy">{t.copy}</p>
                {composer}
                <div className="suggestions" aria-label={language === 'ar' ? 'أسئلة مقترحة' : 'Suggested questions'}>
                  <button type="button" onClick={() => selectPrompt('prompt1')}>{t.prompt1}</button>
                  <button type="button" onClick={() => selectPrompt('prompt2')}>{t.prompt2}</button>
                  <button type="button" onClick={() => selectPrompt('prompt3')}>{t.prompt3}</button>
                </div>
                {statusRow}
              </section>
            ) : (
              <section className="chat" aria-live="polite">
                {messages.map((message, index) => (
                  <article className={`message ${message.role}`} key={index}>
                    {message.role === 'assistant' && (
                      <span className="assistant-mark" aria-hidden="true"><SparkIcon size={16} /></span>
                    )}
                    {message.text && <p className="bubble">{message.text}</p>}
                    {message.cards?.map((card, cardIndex) => (
                      <div className="source-card" key={`${card.type}-${card.number}-${cardIndex}`}>
                        {card.type === 'quran' ? (
                          <>
                            <div className="source-label">
                              {language === 'ar'
                                ? `القرآن الكريم · سورة ${card.surahName} · الآية ${card.ayah}`
                                : `Quran · Surah ${card.surahName} · Ayah ${card.ayah}`}
                            </div>
                            <blockquote>{card.text}</blockquote>
                            {card.tafsir && <p className="tafsir">{card.tafsir}</p>}
                            <a href={`https://quran.com/${card.surah}/${card.ayah}`} target="_blank" rel="noreferrer">
                              {language === 'ar' ? 'عرض في المصحف' : 'View in Quran'}
                            </a>
                          </>
                        ) : (
                          <>
                            <div className="source-label">
                              {language === 'ar' ? `حديث صحيح · ${card.number}` : `Sahih hadith · ${card.number}`}
                            </div>
                            <blockquote>{card.text}</blockquote>
                            {card.reference && <p className="reference">{card.reference}</p>}
                          </>
                        )}
                      </div>
                    ))}
                    {message.extras?.length > 0 && (
                      <button className="more-button" type="button" onClick={() => showMore(index)}>
                        {t.more} <span className="more-count">({message.extras.length})</span>
                      </button>
                    )}
                  </article>
                ))}
              </section>
            )}
          </div>
        </main>

        {messages.length > 0 && (
          <footer>
            {statusRow}
            {composer}
          </footer>
        )}
      </div>

      {authOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => event.target === event.currentTarget && closeAuth()}
        >
          <section
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
          >
            <button className="modal-close" type="button" onClick={closeAuth} aria-label={t.close}>×</button>
            <h2 id="auth-title">{authMode === 'login' ? t.login : t.signUp}</h2>
            <p>{t.authRequired}</p>
            <p className="account-privacy">{t.saveInAccount}</p>
            <form onSubmit={handleAuth}>
              <label>
                {t.email}
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoFocus
                />
              </label>
              <label>
                {t.password}
                <input
                  type="password"
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={6}
                  required
                />
              </label>
              {authError && <div className="auth-error" role="alert">{authError}</div>}
              {authNotice && <div className="auth-notice" role="status">{authNotice}</div>}
              <button className="auth-submit" type="submit" disabled={authBusy}>
                {authBusy ? t.pleaseWait : authMode === 'login' ? t.signIn : t.signUp}
              </button>
            </form>
            {authNeedsConfirm && (
              <button className="auth-resend" type="button" onClick={resendConfirmation} disabled={authBusy}>
                {t.resend}
              </button>
            )}
            <button
              className="auth-switch"
              type="button"
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'signup' : 'login')
                setAuthError('')
                setAuthNotice('')
                setAuthNeedsConfirm(false)
              }}
            >
              {authMode === 'login' ? t.noAccount : t.hasAccount}
            </button>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
