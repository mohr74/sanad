import { useEffect, useRef, useState } from 'react'
import './App.css'

const logoUrl = `${import.meta.env.BASE_URL}sanad-logo.jpg`

const crisis = {
  title: 'محتاج مساعدة عاجلة؟',
  text: 'إذا كنت في خطر مباشر أو تراودك أفكار بإيذاء نفسك، لا تبقَ وحدك. تواصل فورًا مع شخص تثق به واطلب منه أن يبقى بجانبك، واتصل بالطوارئ أو بالخط الساخن للصحة النفسية 16328.',
}

const comfortExclusions = [
  'العذاب',
  'الخلود',
  'النار',
  'العقوبة',
  'المشركين',
  'الكفار',
]

function isCrisis(text) {
  return /(انتحار|أقتل نفسي|أؤذي نفسي|عايز أموت|عايز اموت|عايز أنهي حياتي|مش عايز أكمل|مش قادر أكمل|لا أريد الحياة|حياة مفيش لها معنى|مفيش فايدة من حياتي)/u.test(text)
}

function isRuling(text) {
  return /(حلال|حرام|حكم|واجب|سنة|مباح|يجوز|لا يجوز|هل.*صلاة|هل.*صيام)/u.test(text)
}

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [status, setStatus] = useState('جارٍ إعداد البحث...')
  const [ready, setReady] = useState(false)
  const workerRef = useRef(null)

  useEffect(() => {
    const worker = new Worker(new URL('./workers/search.worker.js', import.meta.url), { type: 'module' })
    workerRef.current = worker
    worker.onmessage = (event) => {
      if (event.data.type === 'status') setStatus(event.data.text)
      if (event.data.type === 'ready') {
        setReady(true)
        setStatus('جاهز')
      }
      if (event.data.type === 'results') {
        setMessages((old) => [...old, buildAnswer(event.data.results, event.data.query)])
      }
      if (event.data.type === 'error') setStatus(`تعذّر إعداد البحث: ${event.data.message}`)
    }
    worker.postMessage({ type: 'init' })
    return () => worker.terminate()
  }, [])

  function buildAnswer(results, query) {
    const crisisMode = isCrisis(query)
    const filtered = crisisMode
      ? results.filter((item) => !comfortExclusions.some((word) => `${item.text} ${item.tafsir || ''}`.includes(word)))
      : results
    const cards = filtered.slice(0, 3)
    if (!cards.length) return { role: 'assistant', cards: [], text: 'لم أعثر على نص مرتبط بوضوح بسؤالك ضمن المصادر المتاحة.' }
    const text = crisisMode
      ? crisis.text
      : isRuling(query)
        ? 'هذه النصوص للتذكرة وليست فتوى. اسأل دار الإفتاء عن الحكم في حالتك.'
        : 'إليك النصوص الأقرب إلى سؤالك من القرآن الكريم والأحاديث المتفق عليها.'
    return { role: 'assistant', cards, text }
  }

  const send = (event) => {
    event.preventDefault()
    const query = input.trim()
    if (!query || !ready) return
    setMessages((old) => [...old, { role: 'user', text: query }])
    setInput('')
    setStatus('جارٍ البحث...')
    workerRef.current.postMessage({ type: 'search', query })
  }

  const startNewChat = () => {
    setMessages([])
    setInput('')
  }

  const selectPrompt = (prompt) => {
    setInput(prompt)
    document.querySelector('#question-input')?.focus()
  }

  return (
    <div className="app">
      <header>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
          <span className="brand-copy"><strong>Sanad AI</strong><small>سند · القرآن والسنة</small></span>
        </div>
        <nav className="top-actions" aria-label="روابط سريعة">
          <button className="new-chat" type="button" onClick={startNewChat}>محادثة جديدة</button>
          <a className="urgent" href="#urgent"><span aria-hidden="true">!</span> محتاج مساعدة عاجلة؟</a>
        </nav>
      </header>
      <main>
        <div className={`conversation ${messages.length ? 'has-messages' : 'is-empty'}`}>
          {messages.length === 0 ? (
            <section className="welcome">
              <span className="welcome-mark" aria-hidden="true"><img src={logoUrl} alt="" /></span>
              <p className="eyebrow">أهلًا بك في</p>
              <h1>Sanad AI</h1>
              <p className="welcome-copy">مساحة هادئة للسؤال والتأمل، تستند إلى آيات القرآن الكريم والأحاديث المتفق عليها.</p>
              <div className="suggestions" aria-label="أمثلة لأسئلة">
                <button type="button" onClick={() => selectPrompt('أبحث عن آيات وأحاديث عن السكينة وقت الضيق')}>السكينة وقت الضيق</button>
                <button type="button" onClick={() => selectPrompt('ما الآيات والأحاديث عن الصبر؟')}>آيات وأحاديث عن الصبر</button>
                <button type="button" onClick={() => selectPrompt('أريد فهم معنى آية')}>فهم معنى آية</button>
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
                          <div className="source-label">القرآن الكريم · سورة {card.surahName} · الآية {card.ayah}</div>
                          <blockquote>{card.text}</blockquote>
                          {card.tafsir && <p className="tafsir">{card.tafsir}</p>}
                          <a href={`https://quran.com/${card.surah}/${card.ayah}`} target="_blank" rel="noreferrer">عرض في المصحف</a>
                        </>
                      ) : (
                        <>
                          <div className="source-label">حديث متفق عليه · {card.number}</div>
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
            <strong>{crisis.title}</strong>
            <p>{crisis.text}</p>
          </aside>
        </div>
      </main>
      <footer>
        <div className="status">{status}</div>
        <form onSubmit={send}>
          <input
            id="question-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="اكتب ما يشغل بالك..."
            aria-label="سؤال المستخدم"
            disabled={!ready}
          />
          <button type="submit" disabled={!ready || !input.trim()} aria-label="إرسال السؤال">
            <span>إرسال</span><span aria-hidden="true">↑</span>
          </button>
        </form>
        <p className="disclaimer">Sanad AI أداة للاستذكار، وليست فتوى أو بديلًا عن سؤال عالم أو طبيب.</p>
      </footer>
    </div>
  )
}

export default App
