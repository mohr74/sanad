import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import './App.css'

const logoUrl = `${import.meta.env.BASE_URL}sanad-logo.jpg`

const strings = {
  ar: {
    newChat: 'محادثة جديدة',
    urgent: 'محتاج مساعدة عاجلة؟',
    welcome: 'أهلًا بك في',
    copy: 'مساحة هادئة للسؤال والتأمل، تستند إلى آيات القرآن الكريم والأحاديث المتفق عليها.',
    prompt1: 'السكينة وقت الضيق',
    prompt2: 'آيات وأحاديث عن الصبر',
    prompt3: 'فهم معنى آية',
    placeholder: 'اكتب ما يشغل بالك...',
    send: 'إرسال',
    ready: 'جاهز',
    setup: 'جارٍ إعداد البحث...',
    searching: 'جارٍ البحث...',
    history: 'المحادثات',
    login: 'تسجيل الدخول',
    logout: 'تسجيل الخروج',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    savedFailure: 'تعذّر حفظ المحادثة. راجع إعداد جدول المحادثات في Supabase.',
    historyFailure: 'تعذّر تحميل سجل المحادثات.',
    saved: 'تم حفظ المحادثة',
    saveInAccount: 'تُحفظ محادثاتك في حسابك، ولا يطّلع عليها سواك.',
    signIn: 'دخول',
    signUp: 'إنشاء حساب',
    noAccount: 'ليس لديك حساب؟ إنشاء حساب',
    hasAccount: 'لديك حساب؟ تسجيل الدخول',
    authRequired: 'سجّل الدخول لحفظ المحادثات واستعادتها.',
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
    prompt3: 'Understanding a verse',
    placeholder: 'What is on your mind?',
    send: 'Send',
    ready: 'Ready',
    setup: 'Preparing search...',
    searching: 'Searching...',
    history: 'Chats',
    login: 'Sign in',
    logout: 'Sign out',
    email: 'Email',
    password: 'Password',
    savedFailure: 'Could not save this chat. Check the Supabase conversations table setup.',
    historyFailure: 'Could not load chat history.',
    saved: 'Chat saved',
    saveInAccount: 'Your chats are saved to your account and are private to you.',
    signIn: 'Sign in',
    signUp: 'Create account',
    noAccount: 'No account? Create one',
    hasAccount: 'Already have an account? Sign in',
    authRequired: 'Sign in to save and restore chats.',
    dark: 'Dark',
    light: 'Light',
    arLabel: 'العربية',
    enLabel: 'English',
    disclaimer: 'Sanad AI is for remembrance only, not a fatwa or a replacement for an expert or doctor.',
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

function App() {
  const initialLanguage = localStorage.getItem('sanad-language')
    || (navigator.language?.toLower?.().startsWith('ar') ? 'ar' : 'en')
  const [language, setLanguage] = useState(initialLanguage)
  const [theme, setTheme] = useState(() => localStorage.getItem('sanad-theme') || 'dark')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [status, setStatus] = useState(strings[initialLanguage].setup)
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [conversations, setConversations] = useState([])
  const [activeConversationId, setActiveConversationId] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const workerRef = useRef(null)
  const activeConversationRef = useRef(null)
  const messagesRef = useRef([])
  const saveQueueRef = useRef(Promise.resolve())
  const userRef = useRef(null)
  const t = strings[language]

  const updateMessages = useCallback((nextMessages) => {
    messagesRef.current = nextMessages
    setMessages(nextMessages)
  }, [])

  const loadConversations = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(30)
    if (error) {
      setStatus(`${t.historyFailure} ${error.message}`)
      return
    }
    setConversations(data || [])
  }, [t.historyFailure])

  const persistConversation = useCallback((nextMessages) => {
    const currentUser = userRef.current
    if (!currentUser || !nextMessages.length) return
    const conversationId = activeConversationRef.current || crypto.randomUUID()
    if (!activeConversationRef.current) {
      activeConversationRef.current = conversationId
      setActiveConversationId(conversationId)
    }
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      const titleMessage = nextMessages.find((message) => message.role === 'user')
      const title = titleMessage?.text?.slice(0, 80) || 'محادثة جديدة'
      const payload = { user_id: currentUser.id, title, messages: nextMessages, updated_at: new Date().toISOString() }
      const { error } = await supabase.from('conversations').upsert({ id: conversationId, ...payload })
      if (error) throw error
      if (activeConversationRef.current === conversationId) {
        setStatus(t.saved)
        await loadConversations(currentUser.id)
      }
    }).catch((error) => setStatus(`${t.savedFailure} ${error.message || ''}`))
    return saveQueueRef.current
  }, [loadConversations, t.saved, t.savedFailure])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('sanad-theme', theme)
    localStorage.setItem('sanad-language', language)
  }, [theme, language])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      const currentUser = data.session?.user || null
      setUser(currentUser)
      userRef.current = currentUser
      if (currentUser) void loadConversations(currentUser.id)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user || null
      setUser(currentUser)
      userRef.current = currentUser
      if (currentUser) void loadConversations(currentUser.id)
      else setConversations([])
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [loadConversations])

  useEffect(() => {
    const worker = new Worker(new URL('./workers/search.worker.js', import.meta.url), { type: 'module' })
    workerRef.current = worker
    worker.onmessage = (event) => {
      if (event.data.type === 'status') setStatus(event.data.text)
      if (event.data.type === 'ready') {
        setReady(true)
        setStatus(language === 'ar' ? strings.ar.ready : strings.en.ready)
      }
      if (event.data.type === 'results') {
        const next = [...messagesRef.current, buildAnswer(event.data.results, event.data.query, language)]
        updateMessages(next)
        persistConversation(next)
      }
      if (event.data.type === 'error') setStatus(language === 'ar' ? `تعذّر إعداد البحث: ${event.data.message}` : `Search setup failed: ${event.data.message}`)
    }
    worker.postMessage({ type: 'init' })
    return () => worker.terminate()
  }, [language, persistConversation, updateMessages])

  function buildAnswer(results, query, lang) {
    const crisisMode = isCrisis(query)
    const filtered = crisisMode
      ? results.filter((item) => !comfortExclusions.some((word) => `${item.text} ${item.tafsir || ''}`.includes(word)))
      : results
    const cards = filtered.slice(0, 3)
    if (!cards.length) {
      return { role: 'assistant', cards: [], text: lang === 'ar' ? 'لم أعثر على نص مرتبط بوضوح بسؤالك ضمن المصادر المتاحة.' : 'No clearly related text was found in the available sources.' }
    }
    const text = crisisMode
      ? (lang === 'ar' ? crisis.textAr : crisis.textEn)
      : isRuling(query)
        ? (lang === 'ar' ? 'هذه النصوص للتذكرة وليست فتوى. اسأل دار الإفتاء عن الحكم في حالتك.' : 'These texts are for remembrance, not a fatwa. Ask a qualified scholar about your case.')
        : (lang === 'ar' ? 'إليك النصوص الأقرب إلى سؤالك من القرآن الكريم والأحاديث المتفق عليها.' : 'Here are the closest texts from the Quran and agreed-upon hadith.')
    return { role: 'assistant', cards, text }
  }

  const send = (event) => {
    event.preventDefault()
    const query = input.trim()
    if (!query || !ready) return
    const nextMessages = [...messagesRef.current, { role: 'user', text: query }]
    updateMessages(nextMessages)
    persistConversation(nextMessages)
    setInput('')
    setStatus(t.searching)
    workerRef.current.postMessage({ type: 'search', query })
  }

  const startNewChat = () => {
    updateMessages([])
    setInput('')
    setActiveConversationId(null)
    activeConversationRef.current = null
    setHistoryOpen(false)
  }

  const openConversation = (conversation) => {
    updateMessages(Array.isArray(conversation.messages) ? conversation.messages : [])
    setActiveConversationId(conversation.id)
    activeConversationRef.current = conversation.id
    setHistoryOpen(false)
  }

  const handleAuth = async (event) => {
    event.preventDefault()
    setAuthBusy(true)
    setAuthError('')
    const action = authMode === 'login'
      ? supabase.auth.signInWithPassword({ email, password })
      : supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}` },
        })
    const { error } = await action
    setAuthBusy(false)
    if (error) {
      setAuthError(error.message)
    } else if (authMode === 'signup') {
      setAuthError(language === 'ar' ? 'تحقق من بريدك لتأكيد الحساب.' : 'Check your email to confirm your account.')
    } else {
      setAuthOpen(false)
    }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    userRef.current = null
    setConversations([])
    startNewChat()
  }

  const selectPrompt = (prompt) => {
    setInput(prompt)
    document.querySelector('#question-input')?.focus()
  }

  const promptText = (key) => ({
    ar: {
      prompt1: 'أبحث عن آيات وأحاديث عن السكينة وقت الضيق',
      prompt2: 'ما الآيات والأحاديث عن الصبر؟',
      prompt3: 'أريد فهم معنى آية',
    },
    en: {
      prompt1: 'Quran and hadith about peace during distress',
      prompt2: 'Verses and hadith about patience',
      prompt3: 'Help me understand a verse',
    },
  })[language][key]

  return (
    <div className="app">
      {user && (
        <aside className={`history-panel ${historyOpen ? 'open' : ''}`} aria-label={t.history}>
          <div className="history-title">{t.history}</div>
          <button className="history-new" type="button" onClick={startNewChat}>{t.newChat}</button>
          <div className="history-list">
            {conversations.map((conversation) => (
              <button
                className={conversation.id === activeConversationId ? 'history-item active' : 'history-item'}
                type="button"
                key={conversation.id}
                onClick={() => openConversation(conversation)}
              >
                {conversation.title}
              </button>
            ))}
          </div>
        </aside>
      )}
      <div className="app-main">
        <header>
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
            <span className="brand-copy"><strong>Sanad AI</strong><small>{language === 'ar' ? 'سند · القرآن والسنة' : 'Sanad · Quran and Sunnah'}</small></span>
          </div>
          <nav className="top-actions" aria-label="Quick links">
            {user && <button className="history-toggle" type="button" onClick={() => setHistoryOpen((open) => !open)} title={t.history}>☰</button>}
            <button className="icon-button" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title={theme === 'dark' ? t.light : t.dark}>
              {theme === 'dark' ? '☀' : '☾'}
            </button>
            <button className="language-button" type="button" onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}>
              {language === 'ar' ? 'EN' : 'ع'}
            </button>
            {user ? (
              <button className="account-button" type="button" onClick={signOut}>{t.logout}</button>
            ) : (
              <button className="account-button" type="button" onClick={() => setAuthOpen(true)}>{t.login}</button>
            )}
            <a className="urgent" href="#urgent"><span aria-hidden="true">!</span> {t.urgent}</a>
          </nav>
        </header>
        <main>
          <div className={`conversation ${messages.length ? 'has-messages' : 'is-empty'}`}>
            {messages.length === 0 ? (
              <section className="welcome">
                <span className="welcome-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
                <p className="eyebrow">{t.welcome}</p>
                <h1>Sanad AI</h1>
                <p className="welcome-copy">{t.copy}</p>
                <div className="suggestions" aria-label="Suggested questions">
                  <button type="button" onClick={() => selectPrompt(promptText('prompt1'))}>{t.prompt1}</button>
                  <button type="button" onClick={() => selectPrompt(promptText('prompt2'))}>{t.prompt2}</button>
                  <button type="button" onClick={() => selectPrompt(promptText('prompt3'))}>{t.prompt3}</button>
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
                            <div className="source-label">{language === 'ar' ? `القرآن الكريم · سورة ${card.surahName} · الآية ${card.ayah}` : `Quran · Surah ${card.surahName} · Ayah ${card.ayah}`}</div>
                            <blockquote>{card.text}</blockquote>
                            {card.tafsir && <p className="tafsir">{card.tafsir}</p>}
                            <a href={`https://quran.com/${card.surah}/${card.ayah}`} target="_blank" rel="noreferrer">{language === 'ar' ? 'عرض في المصحف' : 'View in Quran'}</a>
                          </>
                        ) : (
                          <>
                            <div className="source-label">{language === 'ar' ? `حديث متفق عليه · ${card.number}` : `Agreed upon hadith · ${card.number}`}</div>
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
          <div className="status">{status}</div>
          <form onSubmit={send}>
            <input id="question-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder={t.placeholder} aria-label={language === 'ar' ? 'سؤال المستخدم' : 'User question'} disabled={!ready} />
            <button type="submit" disabled={!ready || !input.trim()} aria-label={t.send}>
              <span>{t.send}</span><span aria-hidden="true">↑</span>
            </button>
          </form>
          <p className="disclaimer">{t.disclaimer}</p>
        </footer>
      </div>

      {authOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setAuthOpen(false)}>
          <section className="auth-modal" role="dialog" aria-modal="true" aria-label={authMode === 'login' ? t.login : t.signUp}>
            <button className="modal-close" type="button" onClick={() => setAuthOpen(false)}>×</button>
            <h2>{authMode === 'login' ? t.login : t.signUp}</h2>
            <p>{t.authRequired}</p>
            <p className="account-privacy">{t.saveInAccount}</p>
            <form onSubmit={handleAuth}>
              <label>{t.email}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
              <label>{t.password}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required /></label>
              {authError && <div className="auth-error">{authError}</div>}
              <button className="auth-submit" type="submit" disabled={authBusy}>{authBusy ? '...' : authMode === 'login' ? t.signIn : t.signUp}</button>
            </form>
            <button className="auth-switch" type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthError('') }}>
              {authMode === 'login' ? t.noAccount : t.hasAccount}
            </button>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
