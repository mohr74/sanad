import { useEffect, useRef, useState } from 'react'
import './App.css'

const crisis = {
  title: 'محتاج مساعدة عاجلة؟',
  text: 'إذا كنت في خطر مباشر أو تفكر تؤذي نفسك، اتصل بشخص قريب منك واطلب منه البقاء معاك. اتصل بالطوارئ أو الخط الساخن الوطني للصحة النفسية 16328.',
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
  const [messages, setMessages] = useState([
    { role: 'assistant', cards: [], text: 'مرحبا بك. اكتب مشكلتك أو سؤالك، وسأذكر الآيات والأحاديث المتعلقة به فقط مع شرح موجز.' },
  ])
  const [input, setInput] = useState('')
  const [status, setStatus] = useState('تحميل فهرس البحث...')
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
      if (event.data.type === 'error') setStatus(`تعذر تجهيز البحث: ${event.data.message}`)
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
    if (!cards.length) return { role: 'assistant', cards: [], text: 'لا يوجد نص مرتبط بهذا السؤال في البيانات المتاحة.' }
    const text = crisisMode
      ? crisis.text
      : isRuling(query)
        ? 'هذا نص للتذكرة وليس فتوى، وللحكم في حالتك اسأل دار الإفتاء.'
        : 'نصوص من المصحف والأحاديث المتفق عليها فقط.'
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

  return (
    <div className="app">
      <header>
        <div className="brand"><span>سند</span><small>القرآن والسنة</small></div>
        <a className="urgent" href="#urgent">محتاج مساعدة عاجلة؟</a>
      </header>
      <main>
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
        <aside id="urgent" className="urgent-panel">
          <strong>{crisis.title}</strong>
          <p>{crisis.text}</p>
        </aside>
      </main>
      <footer>
        <div className="status">{status}</div>
        <form onSubmit={send}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="اكتب سؤالك..."
            aria-label="سؤال المستخدم"
            disabled={!ready}
          />
          <button type="submit" disabled={!ready || !input.trim()} aria-label="إرسال">إرسال</button>
        </form>
        <p className="disclaimer">الموقع للتذكرة وليس بديلاً عن شيخ أو طبيب.</p>
      </footer>
    </div>
  )
}

export default App
