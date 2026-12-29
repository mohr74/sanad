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
    pattern: /^(انا\s+)?(ممكن اسال|ممكن اسال سوال|ممكن سوال|عندي سوال|عايز اسال|عايز اسال سوال|حابب اسال|حابب اسال سوال|اسال سوال|i have a question|can i ask|can i ask a question|may i ask|can i ask you something)( سوال)?$/,
    replies: {
      ar: ['طبعًا، اسأل براحتك. أنا سامعك.', 'اتفضل، خد وقتك واسأل على راحتك.'],
      en: ['Of course — take your time and ask.', 'Sure, go ahead whenever you are ready.'],
    },
  },
  {
    key: 'purpose',
    patterns: [
      /^(الموقع|الموقع ده|الموقع دا|سند|تطبيق سند|التطبيق|التطبيق ده)\s+(معمول|معموله|عاملينه|اتعمل)( ليه| لايه| عشان ايه| لمين)?$/,
      /^(معمول|معموله|عاملينه)\s+(ليه|لايه|عشان ايه)\s+(الموقع|سند|التطبيق)( ده| دا)?$/,
      /^(ليه|لماذا|عشان ايه)\s+(معمول|عاملين|عملتوا|اتعمل|بتعملوا)\s+(الموقع|سند|التطبيق)( ده| دا)?$/,
      /^(ليه|لماذا)\s+(الموقع|سند|التطبيق)( ده| دا)?$/,
      /^(ايه|ايه هو|ايه هي|ما هو|ما هي)\s+(الموقع|سند|تطبيق سند|التطبيق)( ده| دا)?$/,
      /^(الموقع|الموقع ده|سند|التطبيق)( ده| دا)?\s+(بتاع ايه|بتاعه ايه|عن ايه|فايدته ايه|فايدته|ايه)$/,
      /^ايه\s+(فايده|هدف|فكره|غرض|رويه|رساله)\s+(الموقع|الموقع ده|سند|التطبيق)( ده| دا| بتاعتكم| بتاعته)?$/,
      /^ايه\s+(الهدف|الغرض|الفكره|الرويه|الرساله)\s+(من|بتاع|بتاعه)\s+(الموقع|سند|التطبيق)( ده)?$/,
      /^ايه\s+(الرويه|رويه|الرساله|رساله|الهدف|هدف|الفكره|فكره)( بتاعتكم| بتاعت الموقع| بتاعت سند| بتاعته)?$/,
      /^(what is|what s|whats|what was)\s+(this|the)?\s*(site|website|app|project)?\s*(for|about)?$/,
      /^(what is|what s|whats)\s+(this|the|sanad)\s*(site|website|app|project)?\s*(for|about)?$/,
      /^(what is|what s|whats)\s+(the\s+)?(purpose|vision|idea|goal|point)(\s+(of\s+)?(this|the|sanad)?\s*(site|website|app)?)?$/,
      /^why\s+(does\s+)?(this|the)\s+(site|website|app)\s+exist$/,
      /^what can i use (this|the) (site|website|app) for$/,
    ],
    replies: {
      ar: [
        'سند مساحة هادئة للسؤال والتأمل. معمول عشان تلاقي أقرب آية وأقرب حديث لسؤالك بسهولة وهدوء — البحث كله بيتم على جهازك ومحادثاتك محفوظة ليك وحدك. رؤيتنا إنك تلاقي سكينة وفهم بسيط، مش فتوى ولا بديل عن سؤال أهل العلم.',
        'رؤية سند إنه يكون مساحة هادئة تقرّبك من القرآن والسنة بأسلوب بسيط: تسأل براحتك، وتلاقي أقرب آية وحديث لسؤالك على طول. كل حاجة بتشتغل على جهازك ومحادثاتك ليك وحدك، والهدف سكينة وفهم بسيط مش فتوى.',
      ],
      en: [
        'Sanad is a calm space for questions and reflection. It is made so you can find the closest verse and hadith to your question simply and peacefully — search runs entirely on your device, and your chats stay private to you. Our vision is a little calm and simple understanding, not a fatwa or a replacement for asking a scholar.',
        'The vision of Sanad is a quiet space that brings you closer to the Quran and Sunnah in a simple way: ask comfortably and find the closest verse and hadith right away. Everything runs on your device and your chats stay private — the goal is calm and simple understanding, not a fatwa.',
      ],
    },
  },
  {
    key: 'creator',
    patterns: [
      /^(مين|من)\s+(اللي\s+|الذي\s+)?(عامله|عمله|عمل|عامل|صاحب|ورا|بيديره|بيدير|بناه|مبرمجه|سواه|سويه|اسسه|طوره|مطوره|مؤسسه|مؤسس|صانعه|صانع)\s*(الموقع|سند|الموقع ده|الموقع دا|ده|دا|التطبيق)?$/,
      /^(مين|من)\s+(اللي\s+)?(ورا|صاحب|صاحبه)\s+(الموقع|سند|الموقع ده|التطبيق)( ده| دا)?$/,
      /^(مين|من)\s+(صاحب|صاحبه|مالك|مؤسس|مطور)\s+(الموقع|سند|التطبيق|الموقع ده)?$/,
      /^(who|whom)\s+(made|created|built|developed|designed|owns|runs|is behind|made up)\s*(this|the)?\s*(site|website|app|project|sanad|this|it)?$/,
      /^who\s+is\s+(behind|the owner|the maker|the creator|the developer)(\s+of)?\s*(this|the)?\s*(site|website|app|project|sanad|this|it)?$/,
    ],
    replies: {
      ar: ['فاعل خير.', 'فاعل خير، جزاه الله خيرًا.'],
      en: ['A benefactor.', 'A benefactor — someone who preferred to stay anonymous.'],
    },
  },
  {
    key: 'dontKnowWhatToAsk',
    patterns: [
      /^(انا\s+)?(مش عارف|مش عارفه|مش عارفين|محتار|محتاره)$/,
      /^(انا\s+)?(مش عارف|مش عارفه|مش عارفين|محتار|محتاره)\s+(اسال|اسأل|اقول|اقول ايه|ابدأ|ابدا|اسال عن ايه|اسال ايه|اقول ايه)(\s+(ايه|منين|ازاي|خلاص))?$/,
      /^(ايه)\s+(اسالك|اسالكم|اسالك فيه|اسال عن ايه|اسال ايه)$/,
      /^(what should i ask|what can i ask|what can i ask you|where do i start|i dont know what to ask|i do not know what to ask|i don t know what to ask)$/,
    ],
    replies: {
      ar: [
        'طبيعي، خد وقتك. احكي بأي كلمة في بالك وأنا أفهم معاك على راحتك. وممكن تبدأ بحاجة زي: «السكينة وقت الضيق» أو «الصبر» أو «تفسير آية الكرسي».',
        'ولا يهمك، مش لازم يكون سؤالك مرتب. قول أي حاجة في بالك، أو جرّب: «آيات عن الصبر» أو «السكينة وقت الضيق» أو «تفسير آية الكرسي».',
      ],
      en: [
        'That is okay — take your time. Say whatever is on your mind in your own words. You could start with something like “peace in times of distress”, “patience”, or “Ayat al-Kursi”.',
        'No worries — your question does not have to be perfectly worded. Try “verses about patience” or “peace in times of distress”.',
      ],
    },
  },
  {
    key: 'cantExpress',
    patterns: [
      /^(انا\s+)?(مش عارف|مش عارفه|مش قادر|مش قادره)\s+(اعبر|اوصف|اشرح|احكي|اقول اللي جوايا|ارتب كلامي)$/,
      /^(مش لاقي|مش لاقيه)\s+(كلام|كلمات)$/,
      /^(i cant explain|i can t explain|i cannot explain|i dont know how to say it|i don t know how to say it|i cant describe it|i can t describe it|i cannot describe it)$/,
    ],
    replies: {
      ar: ['مش لازم تكون صياغتك مرتبة. احكيها بأي طريقة، حتى لو كلمة أو جملة بسيطة، وأنا هدوّر معاك على راحتك.'],
      en: ['You do not need perfect wording. Say it however it comes — even a single word — and I will search with you.'],
    },
  },
  {
    key: 'newHere',
    patterns: [
      /^(انا\s+)?(جديد|جديده|جديد هنا|اول مره|اول مرة)(\s+(?:هنا|ادخل|اجرب))*/,
      /^(i am new here|i m new here|new here|first time here|this is my first time)$/,
    ],
    replies: {
      ar: ['أهلًا بيك، نورت. خد راحتك في التجربة، واسأل بأي صياغة تحب — ولو حابب تعرف سند معمول لإيه، اسألني.'],
      en: ['Welcome — make yourself at home. Ask in any wording you like; if you want to know what Sanad is for, just ask.'],
    },
  },
]

// Introductions ("اسمي محمد" / "أنا طالب") are matched dynamically so the reply can use the name.
const NAME_BLOCKLIST = new Set([
  'مش', 'عايز', 'عاوزه', 'عاوز', 'حابب', 'حابه', 'حاب', 'محتاج', 'محتاجه', 'اريد', 'ابغي', 'عندي', 'لسه',
  'تايه', 'تعبان', 'تعبانه', 'زعلان', 'زعلانه', 'مكتئب', 'مكتئبه', 'خايف', 'خايفه', 'قلقان', 'قلقانه',
  'متوتر', 'متوتره', 'لوحدي', 'وحيد', 'وحيده', 'جديد', 'جديده', 'هنا', 'من', 'في', 'علي', 'عن', 'مع',
  'بس', 'كده', 'كدا', 'كويس', 'تمام', 'بخير', 'مبسوط', 'مبسوطه', 'فرحان', 'فرحانه', 'حزين', 'حزينه',
  'ضايق', 'متضايق', 'متضايقه', 'مخنوق', 'زهقان', 'فاضي', 'صح', 'غلطان', 'اسف', 'اسفه', 'بسال', 'بدور',
  'بفكر', 'جاي', 'جايه', 'رايح', 'رايحه', 'نايم', 'صاحي', 'جعان', 'عطشان', 'مريض', 'مريضه', 'مشغول',
  'مشغوله', 'موجود', 'جاهز', 'جاهزه', 'متاكد', 'قادر', 'قادره', 'عارف', 'عارفه', 'فاهم', 'فاهمه', 'ناسي',
  'ناسيه', 'بتاع', 'بتاعه', 'مين', 'ايه', 'ايش', 'فين', 'ازاي', 'ليه', 'امتي', 'كم', 'هل', 'هو', 'هي',
  'احنا', 'انا', 'انت', 'انتي', 'ممكن', 'لازم', 'عايزة', 'حابه', 'حاجة', 'حاجه', 'سوال', 'اسال', 'اتكلم',
  'افهم', 'اعرف', 'اقول', 'احكي', 'اشكي', 'افضفض', 'اتامل', 'اتفكر', 'بسأل', 'بساله', 'مسلم', 'مسلمه',
  'مؤمن', 'مؤمنه', 'انسان', 'بني ادم', 'ربنا', 'يارب',
])

const ROLE_WORDS = new Set([
  'طالب', 'طالبه', 'مهندس', 'مهندسه', 'دكتور', 'دكتوره', 'طبيب', 'طيبه', 'طبيبه', 'مدرس', 'مدرسه',
  'معلم', 'معلمه', 'ممرض', 'ممرضه', 'صيدلي', 'صيدلانيه', 'محاسب', 'محاسبه', 'مبرمج', 'مبرمجه', 'موظف',
  'موظفه', 'عامل', 'عامله', 'متقاعد', 'متقاعده', 'مصمم', 'مصممه', 'تاجر', 'تاجره', 'فلاح', 'فلاحه',
  'رائد', 'رائده', 'ربه منزل', 'صانع محتوي', 'كاتب', 'كاتبه', 'شاعر', 'شاعره', 'فنان', 'فنانه',
])

const NAME_INTRO_REPLIES = {
  ar: [
    'أهلًا بيك يا {name}، تشرفنا ونورت المكان. اسأل براحتك.',
    'أهلًا وسهلًا يا {name}، سعيد بوجودك. خد وقتك واسأل زي ما تحب.',
  ],
  en: [
    'Nice to meet you, {name}. Welcome — ask whenever you like.',
    'Welcome, {name}. Good to have you here.',
  ],
}

const ROLE_INTRO_REPLIES = {
  ar: [
    'أهلًا بيك، نورت المكان. ربنا يوفقك وييسرلك أمرك. اسأل براحتك.',
    'أهلًا وسهلًا بيك. تشرفنا، خد وقتك واسأل على راحتك.',
  ],
  en: [
    'Welcome, good to have you here. Ask whenever you like.',
    'Welcome — take your time and ask whatever is on your mind.',
  ],
}

function cleanDisplay(text) {
  return String(text ?? '')
    .replace(DIACRITICS, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:أهلًا|أهلاً|أهلا|اهلا|مرحبا|هلا|هاي|hi|hello|hey)\s+/iu, '')
}

function validName(rawName) {
  const normalizedName = normalize(rawName)
  if (!normalizedName) return null
  const words = normalizedName.split(' ')
  if (words.length > 2) return null
  if (words.some((word) => NAME_BLOCKLIST.has(word))) return null
  if (words.length === 2 && (words[1].startsWith('و') || words[1].length < 2)) return null
  if (/^(?:انا|انت|هو|هي|احنا|مين|ايه|ايش|فين|ازاي|ليه|امتي|كم|هل)$/.test(words[0])) return null
  return rawName.replace(/\s+/g, ' ').trim()
}

const LOCATION_INTRO_REPLIES = {
  ar: [
    'أهلًا بيك، نورت المكان. اسأل براحتك.',
    'أهلًا وسهلًا بيك. خد وقتك واسأل على راحتك.',
  ],
  en: ['Welcome — good to have you here. Ask whenever you like.'],
}

const EN_NAME_BLOCKLIST = new Set([
  'a', 'an', 'the', 'from', 'not', 'so', 'very', 'new', 'here', 'fine', 'good', 'ok', 'okay', 'tired',
  'sad', 'happy', 'sick', 'busy', 'hungry', 'lost', 'confused', 'sorry', 'just', 'student', 'teacher',
  'engineer', 'doctor', 'nurse', 'programmer', 'developer', 'designer', 'accountant', 'lawyer', 'worker',
  'employee', 'manager', 'writer', 'artist', 'muslim', 'human', 'man', 'woman', 'boy', 'girl', 'feeling',
  'anxious', 'worried', 'stressed', 'depressed', 'lonely', 'alone', 'afraid', 'scared', 'down', 'great',
])
const EN_ROLE_WORDS = new Set([
  'student', 'teacher', 'engineer', 'doctor', 'nurse', 'programmer', 'developer', 'designer', 'accountant',
  'lawyer', 'worker', 'employee', 'manager', 'writer', 'artist',
])

function englishIntroductionReply(display, lang, original) {
  const match = display.match(/^(?:my name is|i am|i'm|im)\s+(.+)$/i)
  if (!match) return null
  let raw = match[1].trim()
  const article = raw.match(/^(?:a|an)\s+([A-Za-z]+)$/i)
  if (article) raw = article[1]
  if (!/^[A-Za-z][A-Za-z' -]*$/.test(raw)) return null
  const words = raw.toLowerCase().split(/\s+/)
  if (!words.length || words.length > 2) return null
  if (EN_ROLE_WORDS.has(words[0]) && words.length === 1) {
    return pick(ROLE_INTRO_REPLIES[lang] || ROLE_INTRO_REPLIES.ar, normalize(original))
  }
  if (words.some((word) => EN_NAME_BLOCKLIST.has(word))) return null
  const name = raw.replace(/^[a-z]/, (char) => char.toUpperCase())
  return pick(NAME_INTRO_REPLIES[lang] || NAME_INTRO_REPLIES.ar, normalize(original)).replace('{name}', name)
}

function introductionReply(text, lang) {
  const display = cleanDisplay(text)
  if (!display) return null

  const english = englishIntroductionReply(display, lang, text)
  if (english) return english

  // "أنا محمد من مصر" → greet by name only.
  let match = display.match(/^(?:أنا|انا)\s+(\p{L}+)\s+من\s+\p{L}+(?:\s+\p{L}+)?$/u)
  let rawName = match ? match[1] : null
  if (!rawName) {
    match = display.match(/^(?:أنا|انا)\s+(?:اسمي|اسمى)\s+(.+)$/u)
      || display.match(/^اسمي\s+(.+)$/u)
      || display.match(/^(?:أنا|انا|معاك|معك)\s+(.+)$/u)
    if (match) rawName = match[1]
  }
  if (!rawName) return null

  const name = validName(rawName)
  if (!name) {
    const location = display.match(/^(?:أنا|انا)\s+من\s+(\p{L}+(?:\s+\p{L}+)?)$/u)
    if (location) {
      const placeWords = normalize(location[1]).split(' ')
      if (!placeWords.some((word) => NAME_BLOCKLIST.has(word))) {
        return pick(LOCATION_INTRO_REPLIES[lang] || LOCATION_INTRO_REPLIES.ar, normalize(text))
      }
    }
    return null
  }
  const normalizedName = normalize(name)

  if (ROLE_WORDS.has(normalizedName)) {
    return pick(ROLE_INTRO_REPLIES[lang] || ROLE_INTRO_REPLIES.ar, normalize(text))
  }
  return pick(NAME_INTRO_REPLIES[lang] || NAME_INTRO_REPLIES.ar, normalize(text)).replace('{name}', name)
}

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
const REQUEST_PREFIX = /^(?:عايز|عايزه|حابب|حابه|ممكن|لو سمحت|من فضلك|قولي|قوللي|تقولي|تعرفني|عرفني|ابغي|اريد|احب)\s+/
const REQUEST_VERB = /^(?:اعرف|اعرفني|اسال|تقولي|تحكيلي|قولي|قوللي|وضحلي)\s+/

function intentVariants(normalized) {
  const variants = [normalized]
  let rest = normalized
  for (let i = 0; i < 3 && REQUEST_PREFIX.test(rest); i += 1) {
    rest = rest.replace(REQUEST_PREFIX, '')
    if (!variants.includes(rest)) variants.push(rest)
  }
  const withoutVerb = rest.replace(REQUEST_VERB, '')
  if (withoutVerb !== rest && withoutVerb && !variants.includes(withoutVerb)) variants.push(withoutVerb)
  return variants
}

export function smallTalkReply(text, lang = 'ar') {
  const normalized = normalize(text)
  if (!normalized) return null
  const variants = intentVariants(normalized)
  for (const entry of SMALL_TALK) {
    for (const variant of variants) {
      const matched = entry.pattern
        ? entry.pattern.test(variant)
        : entry.patterns.some((pattern) => pattern.test(variant))
      if (matched) {
        return pick(entry.replies[lang] || entry.replies.ar, normalized)
      }
    }
  }
  return introductionReply(text, lang)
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

export function composeAnswerText(query, lang, { hasResults, isRuling, meta }) {
  const prefix = greetingPrefix(query, lang)
  if (!hasResults) {
    // Check if this is a ruling with no search results
    if (isRuling) {
      return prefix + pick(RULING[lang] || RULING.ar, normalize(query))
    }
    // No results - check if user is in distress or mentions sensitive topics
    const queryNorm = normalize(query)
    const sensitivePatterns = [
      /(أذى.*نفس| إيذاء.*نفس| self.harm| suicide| killing myself)/i,
      /(أريد الموت| أود أن أموت| أريد أن أنهي حياتي)/i,
    ]
    const isSensitive = sensitivePatterns.some((p) => p.test(queryNorm))
    
    if (isSensitive) {
      // Safety first - provide comforting resources without searching
      const safetyAr = [
        'I am concerned about your safety. Please know that you are not alone. If you are feeling overwhelmed, consider reaching out to someone who can support you.',
        'Your wellbeing matters. There are people who want to help. If you are in crisis, please contact a mental health professional or a trusted person.',
      ]
      const safetyEn = [
        'I am concerned about your safety. Please know that you are not alone. If you are feeling overwhelmed, consider reaching out to someone who can support you.',
        'Your wellbeing matters. There are people who want to help. If you are in crisis, please contact a mental health professional or a trusted person.',
      ]
      return lang === 'ar' ? pick(safetyAr, normalize(query)) : pick(safetyEn, normalize(query))
    }
    
    return prefix + pick(NO_RESULTS[lang] || NO_RESULTS.ar, normalize(query))
  }
  if (isRuling) return prefix + pick(RULING[lang] || RULING.ar, normalize(query))
  
  // Has results - check meta for topic info and follow-up guidance
  const topicMeta = meta?.topicMatched
  
  // If we have a topic match, start with a topic-specific intro
  if (topicMeta) {
    const topicIntrosAr = [
      'سؤالك وصل. خد وقتك في القراءة — دي أقرب آية وأقرب حديث لسؤالك.',
      'أهلًا Becky، ودي أقرب آية وأقرب حديث لسؤالك. اقرأ على راحتك.',
      'على راحتك... دي أقرب آية وأقرب حديث لسؤالك.',
      'سمعتك، ودي أقرب آية وأقرب حديث ممكن يكون فيهم سكينة لسؤالك.',
    ]
    const topicIntrosEn = [
      'I hear you. Take your time reading — here are the closest verse and hadith to your question.',
      'Here are the closest verse and hadith to your question. Read at your own pace.',
      'Take your time — these are the closest verse and hadith to your question.',
      'Here is what is closest to your question, with a little calm.',
    ]
    
    // Pick an intro based on topic type (using pick with query seed for consistency)
    const intro = lang === 'ar' ? pick(topicIntrosAr, normalize(query)) : pick(topicIntrosEn, normalize(query))
    
    // Add follow-up suggestions based on topic
    const followUps = generateFollowUpAr(topicMeta, lang)
    if (followUps) {
      return prefix + intro + ' ' + followUps
    }
    return prefix + intro
  }
  
  // No specific topic matched, use regular intros
  return prefix + pick(INTROS[lang] || INTROS.ar, normalize(query))
}

// Generate follow-up suggestions in user language based on topic
function generateFollowUpAr(topicMeta, lang) {
  if (!topicMeta) return null

  const topicType = topicMeta.type || "general"

  let followUpTemplate

  if (topicType === "patience" || topicType === "general") {
    if (lang === "ar") {
      followUpTemplate = `وممكن تبدأ بسؤال زي: \\«آيات عن الصبر\\» أو \\"تفسير آية الكرسي\\".`
    } else {
      followUpTemplate = "You could also try: verses about patience or Ayat al-Kursi."
    }
  } else if (topicType === "marriage" || topicType === "parents") {
    if (lang === "ar") {
      followUpTemplate = " وسوف أوافيكم بأحكام وآيات أخرى عن هذا الموضوع."
    } else {
      followUpTemplate = " I will also provide more verses and hadith on this topic."
    }
  } else if (topicType === "ruling") {
    if (lang === "ar") {
      followUpTemplate = " وهذا مطوَّر بناءً على الفهم العام، ويستحب الرجوع لفقيه في تفاصيل الحكم."
    } else {
      followUpTemplate = " This is based on general understanding; consulting a scholar for ruling details is recommended."
    }
  } else if (topicType === "death" || topicType === "loss") {
    if (lang === "ar") {
      followUpTemplate = " وعلى طول، الصبر رحمة، وأنا موجود لو عايز تسأل عن غير ذلك."
    } else {
      followUpTemplate = " In general, patience is a mercy, and I am here if you want to ask about something else."
    }
  } else {
    if (lang === "ar") {
      followUpTemplate = " وهل عايز تسأل عن موضوع تاني?"
    } else {
      followUpTemplate = " Would you like to ask about another topic?"
    }
  }

  return followUpTemplate
}
