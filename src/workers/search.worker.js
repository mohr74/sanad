import { pipeline, env } from '@xenova/transformers'

env.allowLocalModels = false
env.useBrowserCache = true

const DB_NAME = 'sanad-search'
const STORE_NAME = 'embeddings'

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function dbGet(db, key) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME).objectStore(STORE_NAME).get(key)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function dbPut(db, key, value) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(value, key)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })
}

async function embed(extractor, texts) {
  const vectors = []
  for (let i = 0; i < texts.length; i += 16) {
    const batch = texts.slice(i, i + 16)
    const output = await extractor(batch.map((text) => `passage: ${text}`), {
      pooling: 'mean',
      normalize: true,
    })
    for (let j = 0; j < batch.length; j += 1) {
      vectors.push(Array.from(output[j].data))
    }
    postMessage({ type: 'status', text: `إعداد فهرس البحث: ${Math.min(i + 16, texts.length)} من ${texts.length}` })
  }
  return vectors
}

function cosine(a, b) {
  let sum = 0
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i]
  return sum
}

let corpus = []
let vectors = []
let extractor = null
let fallbackOnly = false

const arabicSurahNames = [
  'الفاتحة','البقرة','آل عمران','النساء','المائدة','الأنعام','الأعراف','الأنفال','التوبة','يونس','هود','يوسف','الرعد','إبراهيم','الحجر','النحل','الإسراء','الكهف','مريم','طه','الأنبياء','الحج','المؤمنون','النور','الفرقان','الشعراء','النمل','القصص','العنكبوت','الروم','لقمان','السجدة','الأحزاب','سبأ','فاطر','يس','الصافات','ص','الزمر','غافر','فصلت','الشورى','الزخرف','الدخان','الجاثية','الأحقاف','محمد','الفتح','الحجرات','ق','الذاريات','الطور','النجم','القمر','الرحمن','الواقعة','الحديد','المجادلة','الحشر','الممتحنة','الصف','الجمعة','المنافقون','التغابن','الطلاق','التحريم','الملك','القلم','الحاقة','المعارج','نوح','الجن','المزمل','المدثر','القيامة','الإنسان','المرسلات','النبأ','النازعات','عبس','التكوير','الانفطار','المطففين','الانشقاق','البروج','الطارق','الأعلى','الغاشية','الفجر','البلد','الشمس','الليل','الضحى','الشرح','التين','العلق','القدر','البينة','الزلزلة','العاديات','القارعة','التكاثر','العصر','الهمزة','الفيل','قريش','الماعون','الكوثر','الكافرون','النصر','المسد','الإخلاص','الفلق','الناس',
]

function textScore(query, text) {
  const normalize = (value) => value
    .replace(/[^\u0600-\u06FF0-9\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const terms = normalize(query).split(' ').filter((term) => term.length > 1)
  const haystack = normalize(text)
  if (!terms.length) return 0
  return terms.reduce((score, term) => score + (haystack.includes(term) ? 1 : 0), 0)
}

function expandEgyptianQuery(query) {
  return `${query}
  ${query.includes('تعبان') || query.includes('متضايق') || query.includes('زعلان') ? 'حزن ضيق كآبة راحة نفس مطمئن' : ''}
  ${query.includes('مخنوق') || query.includes('قلق') || query.includes('خوف') ? 'قلق خوف طمأنينة صبر' : ''}
  ${query.includes('حزين') || query.includes('حزن') ? 'حزن ضيق مصيبة صبر رحمة' : ''}
  `
}

self.onmessage = async (event) => {
  try {
    if (event.data.type === 'init') {
      const [manifest, quran, hadiths] = await Promise.all([
        fetch(`${import.meta.env.BASE_URL}data/manifest.json`).then((response) => response.json()),
        fetch(`${import.meta.env.BASE_URL}data/quran.json`).then((response) => response.json()),
        fetch(`${import.meta.env.BASE_URL}data/hadiths.json`).then((response) => response.json()),
      ])
      const surahNames = new Map(quran.surahs.map((surah) => [surah.number, arabicSurahNames[surah.number - 1] || surah.name]))
      corpus = [
        ...quran.verses.map((verse) => ({
          type: 'quran',
          number: verse.surah * 1000 + verse.ayah,
          surah: verse.surah,
          surahName: surahNames.get(verse.surah),
          ayah: verse.ayah,
          text: verse.text,
          tafsir: verse.tafsir,
          searchText: `${verse.text} ${verse.tafsir || ''}`,
        })),
        ...hadiths.hadiths.map((hadith) => ({
          type: 'hadith',
          number: hadith.number,
          text: hadith.text,
          reference: hadith.reference,
          searchText: hadith.text,
        })),
      ]

      postMessage({ type: 'status', text: 'جارٍ تحميل نموذج البحث...' })
      try {
        extractor = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small')
        const db = await openDb()
        const cacheKey = `${manifest['quran.json']}:${manifest['hadiths.json']}:v1`
        const cached = await dbGet(db, cacheKey)
        if (cached && cached.length === corpus.length) {
          vectors = cached
          postMessage({ type: 'status', text: 'تم تحميل فهرس البحث المحفوظ' })
        } else {
          vectors = await embed(extractor, corpus.map((item) => item.searchText))
          await dbPut(db, cacheKey, vectors)
          postMessage({ type: 'status', text: 'تم حفظ فهرس البحث' })
        }
      } catch (modelError) {
        fallbackOnly = true
        postMessage({ type: 'status', text: 'البحث النصي جاهز' })
        console.warn(modelError)
      }
      postMessage({ type: 'ready' })
    }

    if (event.data.type === 'search') {
      let ranked
      const expandedQuery = expandEgyptianQuery(event.data.query)
      if (!fallbackOnly && extractor && vectors.length) {
        const output = await extractor(`query: ${expandedQuery}`, { pooling: 'mean', normalize: true })
        const queryVector = Array.from(output.data)
        ranked = corpus
          .map((item, index) => ({ item, score: cosine(queryVector, vectors[index]) }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 12)
          .map(({ item }) => item)
      } else {
        ranked = corpus
          .map((item) => ({ item, score: textScore(expandedQuery, item.searchText) }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 12)
          .map(({ item }) => item)
      }
      postMessage({ type: 'status', text: 'اكتمل البحث' })
      postMessage({ type: 'results', query: event.data.query, results: ranked })
    }
  } catch (error) {
    postMessage({ type: 'error', message: error?.message || 'خطأ غير معروف' })
  }
}
