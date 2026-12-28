import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './supabase'
import { loadLocalConversations, randomId, saveLocalConversations } from './storage'
import './App.css'

const logoUrl = `${import.meta.env.BASE_URL}sanad-logo.jpg`
const redirectUrl = `${window.location.origin}${window.location.pathname}`

const strings = {
  ar: {
    newChat: 'محادثة جديدة',
    urgent: 'محتاج مساعدة عاجلة؟',
    welcome: 'أهلًا بك في',
    copy: 'مساحة هادئة للسؤال والتأمل، تستند إلى آيات القرآن الكريم والأحاديث المتفق عليها.',
    prompt1: 'السكينة وقت الضيق',
    prompt2: 'آيات وأحاديث عن الصبر',
    prompt3: 'تفسير آية الكرسي',
    placeholder: 'اكتب ما يشغل بالك...',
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
    close: 'إغلاق',
    dark: 'داكن',
    light: 'فاتح',
    arLabel: 'عربي',
    enLabel: 'English',
    disclaimer: 'Sanad AI أداة للاستذكار، وليست فتوى أو بديلًا عن سؤال عالم أو طبيب.',
  },
  en: {
    newChat: 'New chat',
    urgent: 'Need urgent help?',
    welcome: 'Welcome to',
    copy: 'A calm space for questions and reflection, based on Quranic verses and agreed-upon hadith.',
    prompt1: 'Peace in times of distress',
    prompt2: 'Verses and hadith about patience',
    prompt3: 'Explaining Ayat al-Kursi',
    placeholder: 'What is on your mind?',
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
    close: 'Close',
    dark: 'Dark',
    light: 'Light',
    arLabel: 'العربية',
    enLabel: 'English',
    disclaimer: 'Sanad AI is for remembrance only, not a fatwa or a replacement for an expert or doctor.',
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

const crisis = {
  titleAr: 'محتاج مساعدة عاجلة؟',
  titleEn: 'Need urgent help?',
  textAr: 'إذا كنت في خطر مباشر أو تراودك أفكار بإيذاء نفسك، لا تبقَ وحدك. تواصل فورًا مع شخص تثق به واطلب منه أن يبقى بجانبك، واتصل بالطوارئ أو بالخط الساخن للصحة النفسية 16328.',
  textEn: 'If you are in immediate danger or thinking about hurting yourself, do not stay alone. Contact someone you trust and ask them to stay with you. Contact emergency services or Egypt mental health hotline 16328.',
}

const comfortExclusions = ['العذاب', 'الخلود', 'النار', 'العقوبة', 'المشركين', 'الكفار']

function isCrisis(text) {
  return /(انتحار|أقتل نفسي|أؤذي نفسي|عايز أموت|عايز اموت|عايز أنهي حياتي|مش عايز أكمل|مش قادر أكمل|لا أريد الحياة|suicide|hurt myself|kill myself)/iu.test(text)
}

function isRuling(text) {
  return /(حلال|حرام|حكم|واجب|سنة|مباح|يجوز|لا يجوز|هل.*صلاة|هل.*صيام|ruling|halal|haram)/iu.test(text)
}

function buildAnswer(results, query, lang) {
  const crisisMode = isCrisis(query)
  const filtered = crisisMode
    ? results.filter((item) => !comfortExclusions.some((word) => `${item.text} ${item.tafsir || ''}`.includes(word)))
    : results
  const cards = filtered.slice(0, 3)
  if (!cards.length && !crisisMode) {
    return {
      role: 'assistant',
      cards: [],
      text: lang === 'ar'
        ? 'لم أعثر على نص مرتبط بوضوح بسؤالك ضمن المصادر المتاحة. جرّب صياغة أخرى أو كلمات مفتاحية مختلفة.'
        : 'No clearly related text was found in the available sources. Try different wording or keywords.',
    }
  }
  const text = crisisMode
    ? (lang === 'ar' ? crisis.textAr : crisis.textEn)
    : isRuling(query)
      ? (lang === 'ar' ? 'هذه النصوص للتذكرة وليست فتوى. اسأل دار الإفتاء عن الحكم في حالتك.' : 'These texts are for remembrance, not a fatwa. Ask a qualified scholar about your case.')
      : (lang === 'ar' ? 'إليك النصوص الأقرب إلى سؤالك من القرآن الكريم والأحاديث المتفق عليها.' : 'Here are the closest texts from the Quran and agreed-upon hadith.')
  return { role: 'assistant', cards, text }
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
    writeStorage('sanad-theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    writeStorage('sanad-language', language)
  }, [language])

  // Local search worker: starts once and stays ready; no model downloads.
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
    setBusy(true)
    const nextMessages = [...messagesRef.current, { role: 'user', text: query }]
    updateMessages(nextMessages)
    persistConversation(nextMessages)
    setInput('')
    setStatus({ key: 'searching' })
    requestIdRef.current += 1
    workerRef.current?.postMessage({
      type: 'search',
      query,
      requestId: requestIdRef.current,
      lang: languageRef.current,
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

  return (
    <div className="app">
      {historyOpen && (
        <button className="history-overlay" type="button" aria-label={t.close} onClick={() => setHistoryOpen(false)} />
      )}

      <aside className={`history-panel ${historyOpen ? 'open' : ''}`} aria-label={t.history}>
        <div className="history-head">
          <span className="history-title">{t.history}</span>
          <button className="history-close" type="button" onClick={() => setHistoryOpen(false)} aria-label={t.close}>×</button>
        </div>
        <button className="history-new" type="button" onClick={startNewChat}>
          <span aria-hidden="true">＋</span>
          {t.newChat}
        </button>
        <div className="history-list">
          {conversations.length === 0 ? (
            <p className="history-empty">{t.noHistory}</p>
          ) : (
            conversations.map((conversation) => (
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
                  ×
                </button>
              </div>
            ))
          )}
        </div>
        <div className="history-foot">
          {user ? (
            <>
              <span className="history-email" title={user.email || ''}>{user.email}</span>
              {cloudState === 'missing' && <p className="history-note">{t.cloudOffNote}</p>}
              {cloudState === 'error' && <p className="history-note error-note">{t.historyFailure}</p>}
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
                {t.login}
              </button>
            </>
          )}
        </div>
      </aside>

      <div className="app-main">
        <header>
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
            <span className="brand-copy">
              <strong>Sanad AI</strong>
              <small>{language === 'ar' ? 'سند · القرآن والسنة' : 'Sanad · Quran and Sunnah'}</small>
            </span>
          </div>
          <nav className="top-actions" aria-label={language === 'ar' ? 'أدوات سريعة' : 'Quick actions'}>
            <button
              className="history-toggle"
              type="button"
              onClick={() => setHistoryOpen((open) => !open)}
              title={t.history}
              aria-label={t.history}
            >
              ☰
            </button>
            <button
              className="icon-button"
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title={theme === 'dark' ? t.light : t.dark}
              aria-label={theme === 'dark' ? t.light : t.dark}
            >
              {theme === 'dark' ? '☀' : '☾'}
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
              <button className="account-button" type="button" onClick={signOut}>{t.logout}</button>
            ) : (
              <button className="account-button" type="button" onClick={() => openAuth('login')} title={t.login}>{t.signIn}</button>
            )}
            <a className="urgent" href="#urgent" title={t.urgent} aria-label={t.urgent}>
              <span aria-hidden="true">!</span>
              <span className="urgent-text">{t.urgent}</span>
            </a>
          </nav>
        </header>

        <main ref={mainRef}>
          <div className={`conversation ${messages.length ? 'has-messages' : 'is-empty'}`}>
            {messages.length === 0 ? (
              <section className="welcome">
                <span className="welcome-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
                <p className="eyebrow">{t.welcome}</p>
                <h1>Sanad AI</h1>
                <p className="welcome-copy">{t.copy}</p>
                <div className="suggestions" aria-label={language === 'ar' ? 'أسئلة مقترحة' : 'Suggested questions'}>
                  <button type="button" onClick={() => selectPrompt('prompt1')}>{t.prompt1}</button>
                  <button type="button" onClick={() => selectPrompt('prompt2')}>{t.prompt2}</button>
                  <button type="button" onClick={() => selectPrompt('prompt3')}>{t.prompt3}</button>
                </div>
              </section>
            ) : (
              <section className="chat" aria-live="polite">
                {messages.map((message, index) => (
                  <article className={`message ${message.role}`} key={index}>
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
                              {language === 'ar' ? `حديث متفق عليه · ${card.number}` : `Agreed upon hadith · ${card.number}`}
                            </div>
                            <blockquote>{card.text}</blockquote>
                            {card.reference && <p className="reference">{card.reference}</p>}
                          </>
                        )}
                      </div>
                    ))}
                  </article>
                ))}
              </section>
            )}
            <aside id="urgent" className="urgent-panel">
              <strong>{language === 'ar' ? crisis.titleAr : crisis.titleEn}</strong>
              <p>{language === 'ar' ? crisis.textAr : crisis.textEn}</p>
            </aside>
          </div>
        </main>

        <footer>
          <div className={`status-row ${statusIsError ? 'error' : ''}`} role="status">
            <span>{statusText}</span>
            {status.key === 'loadFailed' && (
              <button className="retry-button" type="button" onClick={retryInit}>{t.retry}</button>
            )}
          </div>
          <form onSubmit={send}>
            <input
              id="question-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t.placeholder}
              aria-label={language === 'ar' ? 'سؤال المستخدم' : 'User question'}
              disabled={!ready || busy}
              autoComplete="off"
            />
            <button type="submit" disabled={!ready || busy || !input.trim()} aria-label={t.send}>
              <span>{t.send}</span>
              <span aria-hidden="true">↑</span>
            </button>
          </form>
          <p className="disclaimer">{t.disclaimer}</p>
        </footer>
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
