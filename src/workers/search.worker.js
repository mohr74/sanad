// Search worker for Sanad AI.
// Runs search offline, sends results + meta back to App.

import { createSearchEngine } from '../lib/search.js'

let engine = null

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
const cleanQuery = data.query || ''
      const searchContext = data.context || {}
      const results = engine.search(cleanQuery, 24, null, searchContext)
      // Return results AND meta
      postMessage({ 
        type: 'results', 
        query: data.query, 
        requestId: data.requestId, 
        lang: data.lang,
        results,
        meta: searchContext.meta || {}
      })
    } catch (error) {
      postMessage({ type: 'error', message: error?.message || 'search failed', requestId: data.requestId })
    }
  }
}

async function init() {
  const base = import.meta.env.BASE_URL
  const [quran, hadiths] = await Promise.all([
    fetch(`${base}data/quran.json`).then((response) => response.json()),
    fetch(`${base}data/hadiths.json`).then((response) => response.json()),
  ])

  const corpus = [
    ...quran.verses.map((verse) => ({
      type: 'quran',
      number: verse.surah * 1000 + verse.ayah,
      surah: verse.surah,
      surahName: verse.surahName || `سورة ${verse.surah}`,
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
