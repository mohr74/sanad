// Gentle small-talk layer: greets the user calmly before/without searching.
// Everything runs locally and deterministically; no external calls.

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640]/g

function normalize(text) {
  return String(text ?? '')
    .replace(DIACRITICS, '')
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ئ/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function pick(list, seed) {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return list[hash % list.length]
}

// Full-message patterns (after normalization: ة→ه, أإآ→ا, ؤ→و, ئ→ي).
const SMALL_TALK = [
  {
    key: 'salam',
    pattern: /^(السلام|سلام|سلامات|سلامو|عليكم السلام|salam|salaam|salamu|assalamu|assalam|assalamualaikum)( عليكم| عليك| alaikum| alaykum| alaykom)?( ورحمه الله)?( وبركاته)?( warahmatullahi?)?( wabarakatuh)?( يا \S+)?$/,
    replies: {
      ar: [
        'وعليكم السلام ورحمة الله وبركاته. أهلًا بيك، نورت. اسأل براحتك.',
        'وعليكم السلام ورحمة الله وبركاته. أسعدتني، خد وقتك واسأل زي ما تحب.',
      ],
      en: [
        'Wa alaikum assalam wa rahmatullahi wa barakatuh. Welcome — take your time.',
        'Peace be upon you too. Welcome, ask whenever you are ready.',
      ],
    },
  },
  {
    key: 'hello',
    pattern: /^(اهلا|اهلين|مرحبا|مرحبتين|هلا|هاي|hi|hello|hey|hiya|greetings)( بيك| بيكم| بك| وسهلا| there)?( يا \S+)?$/,
    replies: {
      ar: [
        'أهلًا وسهلًا بيك. نورت، اسأل براحتك.',
        'أهلًا بيك، سعيد إنك هنا. خد وقتك واسأل زي ما تحب.',
      ],
      en: [
        'Hello, welcome. Take your time — ask whatever is on your mind.',
        'Hi there, good to see you. Ask whenever you are ready.',
      ],
    },
  },
  {
    key: 'morning',
    pattern: /^(صباح الخير|صباح النور|صباح الورد|صباح الفل|صباحك سكر|good morning)( يا \S+)?$/,
    replies: {
      ar: ['صباح النور، ربنا يجعل صباحك هادي ومطمّن.', 'صباح الخير، يومك سعيد إن شاء الله.'],
      en: ['Good morning — wishing you a calm and gentle day.', 'Morning, hope your day is peaceful.'],
    },
  },
  {
    key: 'evening',
    pattern: /^(مساء الخير|مساء النور|مساء الورد|مساء الفل|good evening|good afternoon)( يا \S+)?$/,
    replies: {
      ar: ['مساء النور، مساء هادي ومطمّن.', 'مساء الخير، ربنا يجعل ليلتك سكينة.'],
      en: ['Good evening — wishing you a calm night.', 'Evening, hope the rest of your day is peaceful.'],
    },
  },
  {
    key: 'howAreYou',
    pattern: /^(ازيك|عامل ايه|عامله ايه|اخبارك|اخبارك ايه|كيف حالك|كيفك|كيف الحال|كيف صحتك|how are you|how are you doing|how s it going|how is it going|whats up|what is up|sup|how do you do)( يا \S+| اليوم| today)?$/,
    replies: {
      ar: [
        'الحمد لله، بخير وسلام. ربنا يطمّن قلبك — وإنت عامل إيه؟',
        'الحمد لله، كله تمام. دعواتك، وإنت أخبارك إيه؟',
      ],
      en: [
        'Alhamdulillah, I am well. I hope your heart is at ease — how are you?',
        'All good, thanks be to God. How are you doing?',
      ],
    },
  },
  {
    key: 'thanks',
    pattern: /^(شكرا|مشكور|تسلم|تسلمي|جزاك الله خيرا|جزاك الله كل خير|ربنا يبارك فيك|ربنا يكرمك|thanks|thank you|thanks a lot|thank you so much|thank you very much|thx|ty|many thanks)( يا \S+| جدا| كتير| جزيلا)?$/,
    replies: {
      ar: [
        'العفو، ربنا يبارك فيك. لو حابب تسأل عن أي حاجة أنا معاك.',
        'على الرحب والسعة. في انتظار سؤالك على راحتك.',
      ],
      en: ['You are welcome. Ask anytime — I am here.', 'My pleasure. Take your time.'],
    },
  },
  {
    key: 'farewell',
    pattern: /^(مع السلامه|في امان الله|في حفظ الله|الى اللقاء|باي|وداعا|bye|goodbye|see you|see you later|take care|farewell)( يا \S+)?$/,
    replies: {
      ar: ['في أمان الله، ربنا يرعاك.', 'مع السلامة، في حفظ الرحمن.'],
      en: ['Take care, and peace be with you.', 'Goodbye — may you stay safe.'],
    },
  },
  {
    key: 'whoAreYou',
    pattern: /^(مين انت|من انت|انت مين|اسمك ايه|who are you|what are you|what is your name|whats your name|what s your name)( يا \S+)?$/,
    replies: {
      ar: [
        'أنا سند، مساحة هادئة للسؤال والتأمل. اسأل بأي صياغة تحب، وأنا أدوّر لك على أقرب آية وحديث.',
      ],
      en: [
        'I am Sanad — a calm space for questions and reflection. Ask in any wording you like, and I will look for the closest verse and hadith.',
      ],
    },
  },
  {
    key: 'question',
    pattern: /^(ممكن اسال|ممكن اسال سوال|ممكن سوال|عندي سوال|عايز اسال|عايز اسال سوال|حابب اسال|حابب اسال سوال|اسال سوال|i have a question|can i ask|can i ask a question|may i ask|can i ask you something)( سوال)?$/,
    replies: {
      ar: ['طبعًا، اسأل براحتك. أنا سامعك.', 'اتفضل، خد وقتك واسأل على راحتك.'],
      en: ['Of course — take your time and ask.', 'Sure, go ahead whenever you are ready.'],
    },
  },
]

const GREETING_START = /^(السلام عليكم|سلام عليكم|السلام|سلام|اهلا|مرحبا|هلا|هاي|salam|salaam|assalamu|assalam|assalamualaikum|hello|hi|hey)(?:\s|$)/

const INTROS = {
  ar: [
    'سؤالك وصل. خد وقتك في القراءة — دي أقرب آية وأقرب حديث لسؤالك.',
    'أهلًا بك، ودي أقرب آية وأقرب حديث لسؤالك. اقرأ على راحتك.',
    'على راحتك... دي أقرب آية وأقرب حديث لسؤالك.',
    'سمعتك، ودي أقرب آية وأقرب حديث ممكن يكون فيهم سكينة لسؤالك.',
  ],
  en: [
    'I hear you. Take your time reading — here are the closest verse and hadith to your question.',
    'Here are the closest verse and hadith to your question. Read at your own pace.',
    'Take your time — these are the closest verse and hadith to your question.',
    'Here is what is closest to your question, with a little calm.',
  ],
}

const RULING = {
  ar: ['سؤالك عن حكم؛ فاكر إن Sanad AI أداة للاستذكار، وليست فتوى. ودي أقرب آية وأقرب حديث لسؤالك.'],
  en: ['Questions like this are about religious rulings; Sanad AI is a tool for remembrance, not a fatwa. Here are the closest verse and hadith.'],
}

const NO_RESULTS = {
  ar: [
    'مش لاقي نص مرتبط بوضوح بسؤالك. خد وقتك وجرّب تحكيه بطريقتك أو بكلمات أبسط، وأنا هدوّر معاك تاني.',
    'ما وصلني سؤالك واضح أوي. جرّب صياغة تانية على راحتك، أنا معاك.',
  ],
  en: [
    'I could not find a clear match for your question. Try saying it in your own words or with simpler words — I am here with you.',
    'No clearly related text yet. Take your time and try different wording.',
  ],
}

// Returns a calm reply when the whole message is just a greeting or small talk.
export function smallTalkReply(text, lang = 'ar') {
  const normalized = normalize(text)
  if (!normalized) return null
  for (const entry of SMALL_TALK) {
    if (entry.pattern.test(normalized)) {
      return pick(entry.replies[lang] || entry.replies.ar, normalized)
    }
  }
  return null
}

// If the user opens their question with a greeting ("السلام عليكم، عندي سؤال عن..."),
// answer the greeting first and let the search continue.
export function greetingPrefix(text, lang = 'ar') {
  const normalized = normalize(text)
  if (!normalized || !GREETING_START.test(normalized)) return ''
  if (/^(السلام عليكم|سلام عليكم|السلام|سلام|salam|salaam|assalamu|assalam|assalamualaikum)(?:\s|$)/.test(normalized)) {
    return lang === 'ar' ? 'وعليكم السلام ورحمة الله. ' : 'Wa alaikum assalam. '
  }
  return lang === 'ar' ? 'أهلًا بيك. ' : 'Hello. '
}

const LEADING_GREETING = /^(?:السلام عليكم|سلام عليكم|السلام|سلام|اهلا وسهلا|اهلا|مرحبا|هلا|هاي|salam|salaam|salamu alaikum|assalamu alaikum|assalam alaikum|assalamualaikum|hello|hi|hey)(?:\s+|$)/
const LEADING_NAME = /^(?:يا سند|سند)(?:\s+|$)/

// Removes a leading greeting ("السلام عليكم، عايز أسأل عن...") so the search only sees
// the actual question. Returns normalized text; empty string means the message was
// nothing but a greeting.
export function stripGreeting(text) {
  let rest = normalize(text)
  while (LEADING_GREETING.test(rest)) rest = rest.replace(LEADING_GREETING, '').trim()
  while (LEADING_NAME.test(rest)) rest = rest.replace(LEADING_NAME, '').trim()
  return rest
}

export function composeAnswerText(query, lang, { hasResults, isRuling }) {
  const prefix = greetingPrefix(query, lang)
  if (!hasResults) return prefix + pick(NO_RESULTS[lang] || NO_RESULTS.ar, normalize(query))
  if (isRuling) return prefix + pick(RULING[lang] || RULING.ar, normalize(query))
  return prefix + pick(INTROS[lang] || INTROS.ar, normalize(query))
}
