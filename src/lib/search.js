// Local Arabic search engine for Sanad.
// Runs fully offline: no model downloads, no external services.

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u06E6\uFEFF]/g
const TATWEEL = /\u0640+/g
const NON_WORD = /[^\p{L}\p{N}]+/gu

function normalizeWith(text, daggerToAlef) {
  let value = String(text ?? '')
  if (daggerToAlef) value = value.replace(/\u0670/g, 'ا')
  return value
    .replace(DIACRITICS, '')
    .replace(/\u0670/g, '')
    .replace(TATWEEL, '')
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ئ/g, 'ي')
    .replace(/ؤ/g, 'و')
    // Uthmani spellings that use waw where standard Arabic uses alef.
    .replace(/الصلواة|الصلوة/g, 'الصلاه')
    .replace(/الزكواة|الزكوة/g, 'الزكاه')
    .replace(/الحيواة|الحيوة/g, 'الحياه')
    .replace(/الربوا/g, 'الربا')
    .replace(/مشكواة|مشكوة/g, 'مشكاه')
    .replace(/ة/g, 'ه')
    .replace(/ء/g, '')
    .replace(NON_WORD, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeArabic(text) {
  return normalizeWith(text, true)
}

// Quranic text has optional dagger alefs. Indexing both spellings (with and
// without the alef) lets modern queries match Uthmani orthography.
function normalizeForIndex(text, isQuran) {
  const withAlef = normalizeWith(text, true)
  if (!isQuran) return withAlef
  const withoutAlef = normalizeWith(text, false)
  return withoutAlef === withAlef ? withAlef : `${withoutAlef} ${withAlef}`
}

const STOPWORDS = new Set([
  'في', 'من', 'مني', 'علي', 'عليا', 'عليك', 'الي', 'عن', 'ان', 'انه', 'اني', 'انا', 'انت', 'انتي', 'هو', 'هي',
  'هم', 'هن', 'احنا', 'نحن', 'هذا', 'هذه', 'ذلك', 'تلك', 'الذي', 'التي', 'الذين', 'اللاتي', 'ما', 'ماذا',
  'لماذا', 'كيف', 'متي', 'اين', 'هل', 'يا', 'مع', 'عند', 'عندي', 'لدي', 'كان', 'كانت', 'يكون', 'تكون',
  'قد', 'لقد', 'ثم', 'او', 'ام', 'بل', 'لكن', 'لا', 'لم', 'لن', 'مش', 'مو', 'ليس', 'و', 'ف', 'ب', 'ل', 'ك',
  'ال', 'به', 'بها', 'بهم', 'منه', 'منها', 'عليه', 'عليها', 'فيه', 'فيها', 'اي', 'ايه', 'ايش', 'ازاي',
  'يعني', 'بس', 'كده', 'كدا', 'جدا', 'قوي', 'اوي', 'خالص', 'شويه', 'حاجه', 'حاجات', 'عايز', 'عاوزه',
  'عاوز', 'عاوزه', 'اريد', 'ابغي', 'ابحث', 'دور', 'سؤال', 'اسال', 'ممكن', 'لو', 'سمحت', 'فضلك', 'رجاء',
  'ايات', 'احاديث', 'حديث', 'حديثا', 'قران', 'الكريم', 'سوره', 'تفسير', 'معني', 'فهم', 'شرح', 'نص',
  'نصوص', 'ذكرني', 'قوللي', 'قولي', 'اعرف', 'عرفني', 'حابب', 'حابه', 'شيء', 'شي', 'كل', 'بعض', 'ايضا',
  'كما', 'حول', 'عبر', 'بين', 'ليه', 'لي', 'لك', 'لينا', 'عارف', 'اعمل', 'اقول', 'بقدر', 'قصه', 'حكايه',
])

// Thematic expansions map everyday (including Egyptian) wording to Quranic/classical terms.
// Terms and triggers are normalized at module load.
const THEME_DEFS = [
  {
    triggers: [
      'تعبان', 'تعبانه', 'تعب', 'تعبت', 'متعب', 'مرهق', 'زعلان', 'زعلانه', 'حزين', 'حزينه', 'حزن',
      'متضايق', 'متضايقه', 'مضايق', 'ضايق', 'ضايقه', 'ضيقه', 'ضيق', 'مخنوق', 'مخنوقه', 'مكتئب',
      'مكتئبه', 'اكتئاب', 'هم', 'غم', 'كرب', 'وحيد', 'وحيده', 'لوحدي', 'مستوحش', 'قلقان', 'قلق',
      'متوتر', 'خايف', 'خايفه', 'خوف', 'فزع', 'مرعوب', 'رعب', 'مذعور', 'وسواس', 'مكسور', 'منكسر',
      'مهموم', 'مهمومه', 'مغموم', 'مغمومه', 'محبط', 'محبطه', 'يائس', 'يائسه', 'مش قادر', 'مش قادره',
      'نفسي', 'ضاق', 'ضايقني',
    ],
    terms: [
      'طمانينه', 'طمين', 'يطمين', 'تطمين', 'مطمين', 'اطمين', 'سكينه', 'سكين', 'سكن', 'يسكن', 'امن', 'امان', 'ذكر', 'قلب', 'قلوب', 'صدر',
      'صدور', 'رحمه', 'لطف', 'يسر', 'فرج', 'كشف', 'ضر', 'هم', 'غم', 'حزن', 'ضيق', 'كرب', 'خوف', 'صبر',
      'صابر', 'توكل', 'حسب', 'وكيل', 'قريب', 'مجيب', 'دعاء', 'نور', 'هدي', 'رحيم', 'لطيف',
    ],
  },
  {
    triggers: [
      'صبر', 'صبري', 'صابر', 'صابره', 'نفد', 'زهقت', 'زهقان', 'زهقانه', 'مليت', 'ملل', 'ابتلاء', 'بلاء',
      'مصيبه', 'شده', 'ازمه', 'محنه', 'فتنه', 'فشل', 'فشلت', 'خسرت', 'خساره', 'قنط', 'قنوط', 'مستسلم',
      'تعبت', 'تعب',
    ],
    terms: [
      'صبر', 'صابر', 'صابرون', 'صابرين', 'يصبر', 'اصبر', 'اصبروا', 'صبروا', 'صبرا', 'ابتلاء', 'ابتلي',
      'بلاء', 'فتنه', 'اجر', 'عوض', 'فرج', 'يسر', 'عسر', 'رحمه', 'تمكين', 'نصر', 'صالحين', 'يبتلي',
    ],
  },
  {
    triggers: [
      'ذنب', 'ذنوب', 'معصيه', 'غلطت', 'غلط', 'غلطه', 'اخطات', 'خطا', 'خجلان', 'ندم', 'نادم', 'ندمان',
      'توبه', 'توب', 'اتوب', 'استغفر', 'استغفار', 'مغفره', 'غفران', 'عفو', 'عفوك', 'مذنب', 'عاصي',
      'غافل', 'غفله', 'بعدت', 'بعدتني', 'يسامحني', 'مغفره',
    ],
    terms: [
      'توبه', 'تاب', 'تواب', 'غفور', 'غفورا', 'رحيم', 'غفران', 'مغفره', 'عفو', 'استغفار', 'اذنب', 'ذنب',
      'ذنوب', 'سيئه', 'سيئات', 'حسنات', 'يبدل', 'رحمه', 'قريب', 'يتوب',
    ],
  },
  {
    triggers: [
      'رزق', 'رزقي', 'فلوس', 'فقر', 'فقير', 'مفلس', 'بطاله', 'شغل', 'شغلي', 'وظيفه', 'وظيفتي', 'بيزنس',
      'مصاريف', 'دين', 'ديون', 'قرض', 'مديون', 'قسط', 'اقساط', 'فاتوره', 'محتاج', 'محتاجه', 'عوز',
      'عوزه', 'فلس', 'راتب', 'مرتب', 'معاش', 'تجاره',
    ],
    terms: [
      'رزق', 'رازق', 'يرزق', 'فضل', 'غني', 'فقر', 'بركه', 'شكر', 'توكل', 'سعي', 'عمل', 'صبر', 'يسر',
      'قرض', 'دين', 'انفاق', 'خزائن', 'واسع', 'كريم', 'سعه', 'مغفره', 'يرزقكم', 'ارزقنا',
    ],
  },
  {
    triggers: [
      'مرض', 'مريض', 'مريضه', 'وجع', 'الم', 'شفاء', 'اشفي', 'شفاني', 'سقم', 'صحه', 'عافيه', 'عمليه',
      'مستشفي', 'دكتور', 'دوا', 'دواء', 'مرضت', 'وجعان', 'وجعانه', 'تعبت', 'تعب',
    ],
    terms: [
      'شفاء', 'يشفي', 'شفا', 'مرض', 'مريض', 'الم', 'صبر', 'اجر', 'رحمه', 'دعاء', 'عافيه', 'سلامه',
      'قران', 'سقم', 'كشف', 'ضر', 'رحيم', 'شفاني', 'مرضت',
    ],
  },
  {
    triggers: [
      'فقدت', 'فقدان', 'مات', 'ميت', 'ماتت', 'وفاه', 'فراق', 'غايب', 'رحل', 'وحيد', 'وحده', 'فقيد',
      'مفقود', 'استرجاع', 'موت', 'قبر', 'اخره', 'جنه', 'نار', 'جنازه', 'عزاء', 'وفيات',
    ],
    terms: [
      'صبر', 'صابرون', 'صابرين', 'استرجاع', 'رحمه', 'جنه', 'صالح', 'اجر', 'موت', 'حياه', 'لقاء', 'امن',
      'سكينه', 'قبر', 'بعث', 'حساب', 'راضيه', 'مرضيه', 'مصيبه', 'راجعون', 'اليه',
    ],
  },
  {
    triggers: [
      'جواز', 'زواج', 'جوزي', 'جوز', 'زوجي', 'مراتي', 'زوجتي', 'خطوبه', 'طلاق', 'خلاف', 'خلافات',
      'مشاكل', 'مشكله', 'بيت', 'بيتي', 'عيله', 'اهل', 'حماتي', 'حمايا', 'انسانه', 'انسان', 'حب', 'حبيب',
      'حبوبه', 'عريس', 'عروسه', 'جوزه',
    ],
    terms: [
      'موده', 'رحمه', 'سكن', 'زوج', 'ازواج', 'احسان', 'معروف', 'صبر', 'صلاح', 'بيت', 'اهل', 'تقوي',
      'عشره', 'ميثاق', 'غليظ', 'اصلاح', 'صلح', 'تراضي', 'معروفا',
    ],
  },
  {
    triggers: [
      'امي', 'ابي', 'والدي', 'والدتي', 'والد', 'والده', 'والدين', 'بر', 'عقوق', 'ابن', 'ابني', 'بنت',
      'بنتي', 'اولاد', 'عيال', 'تربيه', 'اسره', 'اخويا', 'اختي', 'اخي', 'اخت', 'اهل', 'ابناء',
    ],
    terms: [
      'والدين', 'والد', 'والده', 'والدي', 'بر', 'احسان', 'رحمه', 'ولد', 'ذريه', 'صالح', 'اهل', 'شكر',
      'رب', 'اصلاح', 'معروف', 'قولا', 'كريما', 'احسن', 'حسنا', 'يتيما', 'مسكينا',
    ],
  },
  {
    triggers: [
      'دراسه', 'امتحان', 'امتحانات', 'مذاكره', 'جامعه', 'مدرسه', 'ثانويه', 'تخرج', 'نجاح', 'انجح',
      'علم', 'تعلم', 'اجتهاد', 'شهاده', 'كليه', 'بحث', 'تنسيق', 'مجموع', 'درجات',
    ],
    terms: [
      'علم', 'حكمه', 'صبر', 'اجتهاد', 'عمل', 'توفيق', 'رزق', 'فقه', 'ذكر', 'درجه', 'رفعه', 'قلم',
      'كتاب', 'يعلم', 'علمه', 'اجر', 'توفيق', 'يزيد', 'علما',
    ],
  },
  {
    triggers: [
      'هدايه', 'هدايا', 'ضلال', 'شك', 'شكوك', 'يقين', 'ايمان', 'تقوي', 'ثبات', 'تثبيت', 'ضعف',
      'ايمانيات', 'ملتزم', 'التزام', 'ضيعت', 'ضيعتني', 'غفله', 'فتور',
    ],
    terms: [
      'هدي', 'ايمان', 'تقوي', 'بصيره', 'يقين', 'قلب', 'ثبات', 'تثبيت', 'نور', 'غيب', 'رب', 'صبر',
      'ذكر', 'يثبت', 'تولي', 'هداك', 'سبيل', 'صراط', 'مستقيم',
    ],
  },
  {
    triggers: [
      'ظلم', 'ظلموني', 'مظلوم', 'ظالم', 'قهر', 'قهري', 'حق', 'حقي', 'عدل', 'عداله', 'انتقام', 'ارجع',
      'ضاع', 'باطل', 'ظلمه', 'اضطهاد', 'مظلومه',
    ],
    terms: [
      'عدل', 'ظلم', 'حق', 'صبر', 'نصر', 'عفو', 'احسان', 'مظلوم', 'دعاء', 'قصاص', 'قسط', 'ميزان',
      'فرج', 'ظلموا', 'ينصر', 'عدل', 'قسط', 'مظلومين',
    ],
  },
  {
    triggers: ['شكر', 'نعمه', 'نعم', 'حمد', 'رضا', 'قناعه', 'ممتن', 'امتنان', 'فضل', 'منه', 'عطاء', 'نعمه'],
    terms: [
      'شكر', 'شاكر', 'حميد', 'حمد', 'نعمه', 'شكران', 'فضل', 'رحمه', 'خير', 'شاكرون', 'تعملون', 'يشكر',
      'مزيد', 'لئن', 'شكرتم', 'رازق', 'غني', 'نعم',
    ],
  },
  {
    triggers: [
      'محتار', 'حيره', 'اختيار', 'قرار', 'قرارات', 'استخاره', 'تردد', 'تايه', 'ضايع', 'مش لاقي', 'تاييه',
      'مصيري', 'اتجاه', 'طريق',
    ],
    terms: [
      'توكل', 'تفويض', 'هدي', 'صبر', 'دعاء', 'اختيار', 'خير', 'قدر', 'ايمان', 'يسر', 'استخاره', 'مبين',
      'رشد', 'ثبات', 'يلهم', 'روح', 'يهدي', 'سواء', 'سبيل',
    ],
  },
  {
    triggers: ['امل', 'فرج', 'رجاء', 'تفاؤل', 'متفائل', 'راجي', 'بشري', 'مستقبل', 'احلام', 'حلم'],
    terms: ['رحمه', 'فرج', 'يسر', 'رجاء', 'رحيم', 'لطف', 'نصر', 'فضل', 'قريب', 'مجيب', 'بشري', 'تود', 'رب', 'روح'],
  },
  {
    triggers: ['نوم', 'ارق', 'مسهد', 'سهر', 'سهران', 'انام', 'نائم', 'نعسان', 'مش قادر انام'],
    terms: ['ذكر', 'سكينه', 'طمانينه', 'صبر', 'دعاء', 'ايات', 'قلب', 'منام', 'نوم', 'نور', 'يطمين', 'هدوء'],
  },
  {
    triggers: [
      'سامح', 'مسامحه', 'اعتذار', 'قطيعه', 'خصام', 'خصومه', 'زعل', 'مقاطع', 'هجر', 'صفحه', 'مسامح',
      'سامحني', 'اعتذر',
    ],
    terms: [
      'عفو', 'صفح', 'مغفره', 'احسان', 'اصلاح', 'صلح', 'اخوان', 'صبر', 'المقربين', 'الكاظمين', 'الغيظ',
      'العافين', 'محسنين', 'يصفح', 'يعفون',
    ],
  },
  {
    triggers: ['عصب', 'عصبي', 'غضب', 'غضبان', 'اتعصب', 'اعصاب', 'متعصب', 'انفعال', 'انفعلت', 'عصبيه', 'زعلان'],
    terms: [
      'كظم', 'غيظ', 'غضب', 'صبر', 'احسان', 'استعاذه', 'شيطان', 'حلم', 'العافين', 'الكاظمين', 'محسنين',
      'اصلاح', 'الغيظ', 'كاظمين',
    ],
  },
  {
    triggers: [
      'ارضى', 'الرضا', 'رضا', 'راضي', 'راضيه', 'مكتوب', 'نصيب', 'قسمه', 'قضاء', 'قدر', 'اقدار', 'تسليم',
      'حكمه', 'ابتلاء', 'اقبل',
    ],
    terms: [
      'رضي', 'رضوا', 'رضوان', 'رضيت', 'صبر', 'قدر', 'قضاء', 'ايمان', 'تسليم', 'خير', 'اجر', 'امن', 'سكينه',
      'طمانينه', 'راضيه', 'مرضيه', 'يرضون', 'يهدي', 'حكمه',
    ],
  },
  {
    triggers: ['صلاة', 'الصلاه', 'صلاه', 'صلي', 'يصلي', 'فرض', 'فريضه', 'تقصير', 'صلوات', 'ركعتين', 'مسجد'],
    terms: [
      'صلاه', 'الصلاه', 'يصلون', 'صلوا', 'صلي', 'اقيموا', 'ركوع', 'سجود', 'مساجد', 'خشوع', 'ذكر', 'استغفار',
      'فرض', 'زكاه', 'وضوء',
    ],
  },
  {
    triggers: ['توحيد', 'شرك', 'مشرك', 'عباده', 'ربوبيه', 'الحاد', 'ملحد', 'يقين', 'عقيده'],
    terms: ['اله', 'واحد', 'احد', 'شرك', 'لا اله', 'رب', 'عباده', 'اسلام', 'ايمان', 'تقوي', 'توكل', 'سبحان'],
  },
  {
    triggers: ['نفاق', 'رياء', 'تصنع', 'سمعه', 'نفاقي', 'منافق'],
    terms: ['نفاق', 'منافق', 'رياء', 'يراؤون', 'اخلاص', 'قلب', 'مرض', 'سوره المنافقين'],
  },
  {
    triggers: ['توفيق', 'نجاح', 'تيسير', 'تسهيل', 'عقبه', 'صعبه', 'صعب', 'عرقله', 'تعطيل'],
    terms: ['يسر', 'تيسير', 'عسر', 'صبر', 'توكل', 'توفيق', 'هدي', 'سهل', 'يسير', 'خير', 'مخرجا'],
  },
]

const THEMES = THEME_DEFS.map((theme) => ({
  triggers: theme.triggers.map(normalizeArabic),
  terms: [...new Set(theme.terms.map(normalizeArabic))],
}))

// Everyday English wording mapped to Arabic Quranic/classical search terms, so the
// English UI can query the same Arabic corpus without a translation model.
const ENGLISH_MAP_DEFS = [
  {
    match: ['patien', 'persever', 'endur', 'steadfast', 'hardship', 'hardships', 'trial', 'trials', 'test', 'tests', 'suffer', 'suffering'],
    terms: ['صبر', 'صابر', 'صابرون', 'صابرين', 'ابتلاء', 'ابتلي', 'بلاء', 'فتنه', 'اجر', 'يسر', 'فرج'],
  },
  {
    match: ['peace', 'peaceful', 'calm', 'calmness', 'tranquil', 'seren', 'comfort', 'comforting', 'relief', 'relax', 'rest', 'ease'],
    terms: ['سكينه', 'طمانينه', 'طمين', 'تطمين', 'يطمين', 'سكن', 'يسر', 'لطف', 'فرج', 'ذكر', 'قلب', 'قلوب'],
  },
  {
    match: ['anxi', 'worry', 'worri', 'stress', 'distress', 'depress', 'sad', 'sadness', 'grief', 'sorrow', 'unhappy', 'upset', 'overwhelm', 'lonely', 'alone', 'fear', 'afraid', 'scared', 'panic', 'hopeless', 'despair'],
    terms: ['هم', 'غم', 'حزن', 'كرب', 'ضيق', 'خوف', 'فزع', 'طمانينه', 'سكينه', 'صبر', 'رحمه', 'لطف', 'فرج', 'توكل', 'ذكر', 'قلب', 'امن', 'امان'],
  },
  {
    match: ['repent', 'forgiv', 'sin', 'sins', 'guilt', 'guilty', 'ashamed', 'shame', 'mercy', 'merciful', 'pardon'],
    terms: ['توبه', 'تاب', 'تواب', 'غفور', 'غفورا', 'رحيم', 'غفران', 'مغفره', 'عفو', 'استغفار', 'ذنب', 'ذنوب', 'يتوب', 'رحمه'],
  },
  {
    match: ['sleep', 'sleeping', 'insomnia', 'sleepless', 'awake', 'nightmare', 'nightmares', 'bed'],
    terms: ['نوم', 'منام', 'ذكر', 'سكينه', 'طمانينه', 'قلب', 'ايات', 'دعاء'],
  },
  {
    match: ['thank', 'thanks', 'thankful', 'grateful', 'gratitude', 'blessed', 'blessing', 'blessings'],
    terms: ['شكر', 'شاكر', 'حميد', 'حمد', 'نعمه', 'نعم', 'فضل', 'رحمه', 'يشكر', 'شكرتم', 'مزيد'],
  },
  {
    match: ['money', 'wealth', 'poor', 'poverty', 'debt', 'debts', 'job', 'work', 'income', 'salary', 'provision', 'sustenance', 'rizq', 'business', 'unemployed', 'unemployment'],
    terms: ['رزق', 'رازق', 'يرزق', 'فقر', 'فقير', 'دين', 'قرض', 'شكر', 'توكل', 'سعي', 'عمل', 'فضل', 'غني', 'بركه', 'انفاق', 'يسر'],
  },
  {
    match: ['sick', 'sickness', 'ill', 'illness', 'disease', 'pain', 'heal', 'healing', 'health', 'cure', 'hospital', 'medicine', 'operation', 'surgery'],
    terms: ['شفاء', 'يشفي', 'شفا', 'مرض', 'مريض', 'الم', 'صبر', 'اجر', 'رحمه', 'دعاء', 'عافيه', 'سلامه', 'كشف', 'ضر'],
  },
  {
    match: ['death', 'died', 'die', 'dead', 'dying', 'loss', 'lost', 'funeral', 'grave', 'mourning', 'bereavement', 'orphan'],
    terms: ['موت', 'صبر', 'صابرون', 'صابرين', 'استرجاع', 'رحمه', 'جنه', 'قبر', 'بعث', 'حساب', 'مصيبه', 'راجعون', 'اجر'],
  },
  {
    match: ['marriage', 'married', 'marry', 'husband', 'wife', 'spouse', 'family', 'parents', 'parent', 'father', 'mother', 'children', 'child', 'son', 'daughter', 'divorce', 'wedding'],
    terms: ['موده', 'رحمه', 'سكن', 'زوج', 'ازواج', 'احسان', 'معروف', 'صبر', 'والدين', 'والد', 'والده', 'بر', 'ولد', 'ذريه', 'بيت', 'اهل', 'صلاح', 'اصلاح'],
  },
  {
    match: ['anger', 'angry', 'rage', 'furious', 'temper', 'hatred', 'hate', 'jealous', 'jealousy', 'envy'],
    terms: ['غضب', 'كظم', 'غيظ', 'صبر', 'احسان', 'استعاذه', 'شيطان', 'حلم', 'الكاظمين', 'العافين', 'محسنين', 'اصلاح'],
  },
  {
    match: ['guidance', 'guided', 'guide', 'decision', 'decisions', 'choice', 'confused', 'confusion', 'direction', 'purpose', 'meaning', 'istikhara', 'doubt', 'doubts', 'faith', 'believe', 'belief', 'iman'],
    terms: ['هدي', 'توكل', 'تفويض', 'صبر', 'دعاء', 'اختيار', 'خير', 'قدر', 'ايمان', 'يسر', 'مبين', 'رشد', 'ثبات', 'يلهم', 'يهدي', 'سبيل', 'صراط', 'مستقيم', 'يقين', 'تقوي', 'نور'],
  },
  {
    match: ['prayer', 'prayers', 'pray', 'praying', 'salah', 'salat', 'mosque', 'sujud', 'prostration', 'worship'],
    terms: ['صلاه', 'يصلون', 'صلوا', 'صلي', 'اقيموا', 'ركوع', 'سجود', 'مساجد', 'خشوع', 'ذكر', 'استغفار', 'فرض', 'زكاه', 'عباده'],
  },
  {
    match: ['quran', 'quranic', 'koran', 'surah', 'sura', 'ayah', 'ayahs', 'verse', 'verses', 'revelation', 'scripture'],
    terms: ['قران', 'كتاب', 'ايات', 'ذكر', 'تبيان', 'هدي', 'نور'],
  },
  {
    match: ['hadith', 'hadiths', 'sunnah', 'prophet', 'muhammad'],
    terms: ['رسول', 'النبي', 'حديث'],
  },
  {
    match: ['paradise', 'heaven', 'jannah', 'hell', 'hellfire', 'fire', 'judgment', 'resurrection', 'hereafter'],
    terms: ['جنه', 'نار', 'جهنم', 'بعث', 'حساب', 'قيامه', 'الاخره'],
  },
  {
    match: ['charity', 'zakat', 'zakaat', 'giving', 'donation', 'fast', 'fasting', 'ramadan', 'hajj', 'pilgrimage', 'wudu', 'ablution'],
    terms: ['زكاه', 'صدقه', 'انفاق', 'صيام', 'صوم', 'رمضان', 'حج', 'بيت', 'ينفقون', 'ماله'],
  },
  {
    match: ['dua', 'supplication', 'supplicate', 'invocation'],
    terms: ['دعاء', 'ادعوا', 'اجيب', 'مجيب', 'قريب', 'يسالونك', 'استجيب', 'رب'],
  },
  {
    match: ['dhikr', 'remembrance', 'remember', 'remembering'],
    terms: ['ذكر', 'اذكر', 'يذكر', 'قلوب', 'تطمين', 'سكينه'],
  },
  {
    match: ['trust', 'tawakkul', 'rely', 'reliance', 'surrender', 'submit', 'submission', 'destiny', 'fate', 'qadr'],
    terms: ['توكل', 'وكيل', 'حسب', 'تفويض', 'ايمان', 'قدر', 'قضاء', 'تسليم', 'رضي', 'صبر'],
  },
  {
    match: ['kind', 'kindness', 'righteous', 'righteousness', 'justice', 'just', 'oppress', 'oppressed', 'oppression', 'injustice', 'wronged'],
    terms: ['عدل', 'احسان', 'ظلم', 'مظلوم', 'نصر', 'عفو', 'صبر', 'قصاص', 'قسط', 'ميزان', 'فرج', 'ينصر', 'محسنين'],
  },
  {
    match: ['knowledge', 'learn', 'learning', 'study', 'studying', 'exam', 'exams', 'school', 'university', 'education', 'wisdom', 'student'],
    terms: ['علم', 'حكمه', 'يعلم', 'علمه', 'قلم', 'كتاب', 'فقه', 'اجتهاد', 'عمل', 'توفيق', 'يزيد', 'علما', 'رزق'],
  },
  {
    match: ['hope', 'hopeful', 'optimism', 'future', 'dream', 'dreams'],
    terms: ['رحمه', 'فرج', 'يسر', 'رجاء', 'رحيم', 'لطف', 'نصر', 'فضل', 'قريب', 'مجيب', 'بشري', 'تود'],
  },
  {
    match: ['temptation', 'tempted', 'desire', 'lust', 'addict', 'addiction', 'habit', 'habits'],
    terms: ['تقوي', 'صبر', 'استعاذه', 'شيطان', 'نفس', 'هوي', 'غض', 'بصر', 'عفه', 'ايمان', 'ذكر', 'صلاه', 'يغفر'],
  },
  {
    match: ['ayat al kursi', 'ayatul kursi', 'throne verse', 'kursi'],
    terms: ['الكرسي', 'ايه', 'البقره'],
  },
]

const ENGLISH_MAP = ENGLISH_MAP_DEFS.map((entry) => ({
  match: entry.match.map((value) => value.toLowerCase()),
  terms: [...new Set(entry.terms.map(normalizeArabic))],
}))

const PREFIXES = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال']

function baseForm(token) {
  for (const prefix of PREFIXES) {
    if (token.length > prefix.length + 2 && token.startsWith(prefix)) return token.slice(prefix.length)
  }
  if (token.length > 3 && ['و', 'ف'].includes(token[0])) return token.slice(1)
  return token
}

export function analyzeQuery(query) {
  const normalizedQuery = normalizeArabic(query)
  const rawTokens = normalizedQuery ? normalizedQuery.split(' ') : []
  const paddedQuery = ` ${normalizedQuery} `

  const queryForms = new Set()
  for (const token of rawTokens) {
    if (token.length < 2 || /^[a-z]/.test(token)) continue
    const base = baseForm(token)
    if (!STOPWORDS.has(token)) queryForms.add(token)
    if (!STOPWORDS.has(base)) queryForms.add(base)
  }

  const weights = new Map()
  for (const token of queryForms) weights.set(token, 1)

  const tokenSet = new Set(rawTokens.flatMap((token) => [token, baseForm(token)]))

  // Translate English wording into Arabic search terms (offline dictionary).
  const latinTokens = rawTokens.filter((token) => /^[a-z]/.test(token))
  if (latinTokens.length) {
    for (const entry of ENGLISH_MAP) {
      const triggered = entry.match.some((stem) => {
        if (stem.includes(' ')) return paddedQuery.includes(` ${stem} `)
        return latinTokens.some((token) => token === stem || (stem.length >= 5 && token.startsWith(stem)))
      })
      if (!triggered) continue
      for (const term of entry.terms) {
        if (STOPWORDS.has(term)) continue
        if (!weights.has(term)) weights.set(term, 1)
        tokenSet.add(term)
      }
    }
  }

  for (const theme of THEMES) {
    const triggered = theme.triggers.some((trigger) => tokenSet.has(trigger) || paddedQuery.includes(` ${trigger} `))
    if (!triggered) continue
    for (const term of theme.terms) {
      if (!STOPWORDS.has(term)) weights.set(term, Math.max(weights.get(term) || 0, 0.5))
    }
  }

  return {
    normalizedQuery,
    terms: [...weights.entries()],
    coreQuery: [...queryForms].join(' '),
  }
}

function countOccurrences(haystack, term) {
  if (!haystack.includes(term)) return 0
  // Very short terms (like "هم") are also common suffixes inside other words,
  // so require them to appear as standalone words.
  const standalone = term.length <= 2
  let count = 0
  let index = haystack.indexOf(term)
  while (index !== -1 && count < 3) {
    const beforeOk = !standalone || index === 0 || haystack[index - 1] === ' '
    const after = index + term.length
    const afterOk = !standalone || after === haystack.length || haystack[after] === ' '
    if (beforeOk && afterOk) count += 1
    index = haystack.indexOf(term, index + (standalone ? 1 : term.length))
  }
  return count
}

function matchesTerm(doc, term) {
  const textCount = countOccurrences(doc.text, term)
  const tafsirCount = textCount ? 0 : countOccurrences(doc.tafsir, term)
  if (!textCount && !tafsirCount) return 0
  if (textCount) return 3 * (1 + 0.3 * (textCount - 1))
  return 1.5 * (1 + 0.3 * (tafsirCount - 1))
}

export function createSearchEngine(corpus) {
  const docs = corpus.map((item) => {
    const text = normalizeForIndex(item.text, item.type === 'quran')
    const tafsir = normalizeArabic(item.tafsir || '')
    return {
      item,
      text,
      tafsir,
      length: text.length + tafsir.length * 0.6,
    }
  })
  const total = docs.length

  function search(query, limit = 12) {
    const { terms, coreQuery, normalizedQuery } = analyzeQuery(query)
    if (!terms.length) return []

    // Inverse document frequency gives rare, specific words more weight than common ones.
    const stats = terms.map(([term, weight]) => {
      let df = 0
      for (const doc of docs) {
        if (matchesTerm(doc, term)) df += 1
      }
      const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5)) + 0.4
      return { term, weight, idf }
    })

    const wantsAyatKursi = terms.some(([term]) => term === 'الكرسي')

    const hits = []
    for (const doc of docs) {
      const matches = []
      for (const stat of stats) {
        const fieldWeight = matchesTerm(doc, stat.term)
        if (!fieldWeight) continue
        matches.push({ term: stat.term, weight: stat.weight, value: fieldWeight * stat.weight * stat.idf })
      }
      if (!matches.length) continue

      // The same occurrence can match several loosely expanded theme terms
      // ("صبر" inside "اصبروا"); keep only the most specific one to avoid
      // double counting. Explicit query terms are always kept.
      matches.sort((a, b) => b.term.length - a.term.length)
      const kept = []
      for (const match of matches) {
        if (match.weight < 1 && kept.some((other) => other.term.includes(match.term))) continue
        kept.push(match)
      }
      const matched = kept.length

      // Count only the strongest few signals: a very long passage should not win
      // simply because it happens to mention many loosely related words.
      kept.sort((a, b) => b.value - a.value)
      let score = kept.slice(0, 5).reduce((sum, match) => sum + match.value, 0)

      if (coreQuery.length > 5 && (doc.text.includes(coreQuery) || doc.tafsir.includes(coreQuery))) score += 4
      else if (normalizedQuery.length > 5 && doc.text.includes(normalizedQuery)) score += 5

      if (wantsAyatKursi && doc.item.type === 'quran' && doc.item.surah === 2 && doc.item.ayah === 255) score += 12

      // Prefer focused passages over long ones.
      score /= 1 + 0.6 * Math.log1p(Math.max(0, doc.length - 280) / 400)

      hits.push({ item: doc.item, score, matched })
    }

    hits.sort((a, b) => b.score - a.score || b.matched - a.matched || (a.item.text?.length || 0) - (b.item.text?.length || 0))
    const seen = new Set()
    const unique = []
    for (const hit of hits) {
      const key = normalizeArabic(hit.item.text)
      if (seen.has(key)) continue
      seen.add(key)
      unique.push(hit.item)
      if (unique.length >= limit) break
    }
    return unique
  }

  return { search, size: docs.length }
}
