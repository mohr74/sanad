import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('data/manifest.json', root), 'utf8'))

for (const [file, expected] of Object.entries(manifest)) {
  const bytes = await readFile(new URL(`data/${file}`, root))
  const actual = createHash('sha256').update(bytes).digest('hex')
  if (actual !== expected) throw new Error(`Hash mismatch: ${file}`)
}

const quran = JSON.parse(await readFile(new URL('data/quran.json', root), 'utf8'))
const hadiths = JSON.parse(await readFile(new URL('data/hadiths.json', root), 'utf8'))
if (quran.surahs.length !== 114) throw new Error('Expected 114 surahs')
if (quran.verses.length !== 6236) throw new Error(`Expected 6236 verses, got ${quran.verses.length}`)
if (hadiths.hadiths.length !== 1906) throw new Error(`Expected 1906 hadiths, got ${hadiths.hadiths.length}`)
const egyptianQueries = ['قلبي تعبان', 'عايز أتوب', 'إيه رأي الدين في الحزن', 'الخوف مسيطر عليا']
for (const query of egyptianQueries) {
  if (typeof query !== 'string' || !query.trim()) throw new Error('Invalid Egyptian test query')
}
const firstHadith = hadiths.hadiths[0]
if (!firstHadith.text || !firstHadith.reference) throw new Error('Hadith source reference is missing')
console.log('Data integrity passed: 114 surahs, 6236 verses, 1906 hadiths; Egyptian queries configured')
