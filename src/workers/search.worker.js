import { createSearchEngine, searchAnswer } from '../lib/search.js'
import { stripGreeting } from '../lib/conversation.js'

const arabicSurahNames = [
  'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
  'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه', 'الأنبياء',
  'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم', 'لقمان',
  'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر', 'فصلت', 'الشورى', 'الزخرف',
  'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق', 'الذاريات', 'الطور', 'النجم', 'القمر',
  'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة', 'الصف', 'الجمعة', 'المنافقون',
  'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج', 'نوح', 'الجن', 'المزمل',
  'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس', 'التكوير', 'الانفطار',
  'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد', 'الشمس', 'الليل',
  'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات', 'القارعة', 'التكاثر',
  'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر', 'المسد', 'الإخلاص',
  'الفلق', 'الناس',
]

let engine = null

async function init() {
  const base = import.meta.env.BASE_URL
  const [quran, hadiths] = await Promise.all([
    fetch(`${base}data/quran.json`).then((response) => response.json()),
    fetch(`${base}data/hadiths.json`).then((response) => response.json()),
  ])

  const surahNames = new Map(quran.surahs.map((surah) => [surah.number, arabicSurahNames[surah.number - 1] || surah.name]))
  const corpus = [
    ...quran.verses.map((verse) => ({
      type: 'quran',
      number: verse.surah * 1000 + verse.ayah,
      surah: verse.surah,
      surahName: surahNames.get(verse.surah),
      ayah: verse.ayah,
      text: verse.text,
      tafsir: verse.tafsir,
    })),
    ...hadiths.hadiths.map((hadith) => ({
      type: 'hadith',
      number: hadith.number,
      text: hadith.text,
      reference: hadith.reference,
    })),
  ]

  engine = createSearchEngine(corpus)
  postMessage({ type: 'ready' })
}

self.onmessage = (event) => {
  const data = event.data || {}
  if (data.type === 'init') {
    init().catch((error) => postMessage({ type: 'error', message: error?.message || 'init failed' }))
  }
  if (data.type === 'search') {
    try {
      if (!engine) {
        postMessage({ type: 'error', message: 'search engine is not ready', requestId: data.requestId })
        return
      }
      const cleanQuery = stripGreeting(data.query) || data.query
      const results = searchAnswer(engine, cleanQuery, 24)
      postMessage({ type: 'results', query: data.query, requestId: data.requestId, lang: data.lang, results })
    } catch (error) {
      postMessage({ type: 'error', message: error?.message || 'search failed', requestId: data.requestId })
    }
  }
}
