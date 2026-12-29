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
      'ضاق', 'ضايقني',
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
      'مصاريف', 'دين', 'ديون', 'قرض', 'مديون', 'قسط', 'اقساط', 'فاتوره',
      'فلس', 'راتب', 'مرتب', 'معاش', 'تجاره',
    ],
    terms: [
      'رزق', 'رازق', 'يرزق', 'فضل', 'غني', 'فقر', 'بركه', 'شكر', 'توكل', 'سعي', 'عمل', 'صبر', 'يسر',
      'قرض', 'دين', 'انفاق', 'خزائن', 'واسع', 'كريم', 'سعه', 'مغفره', 'يرزقكم', 'ارزقنا',
    ],
  },
  {
    triggers: [
      'مرض', 'مريض', 'مريضه', 'وجع', 'الم', 'شفاء', 'اشفي', 'شفاني', 'سقم', 'صحه', 'عافيه', 'عمليه',
      'مستشفي', 'دكتور', 'دوا', 'دواء', 'مرضت', 'وجعان',
    ],
    terms: [
      'شفاء', 'يشفي', 'شفا', 'مرض', 'مريض', 'الم', 'صبر', 'اجر', 'رحمه', 'دعاء', 'عافيه', 'سلامه',
      'قران', 'سقم', 'كشف', 'ضر', 'رحيم', 'شفاني', 'مرضت',
    ],
  },
  {
    triggers: [
      'فقدان', 'مات', 'ميت', 'ماتت', 'وفاه', 'فراق', 'غايب', 'رحل', 'فقيد',
      'مفقود', 'استرجاع', 'موت', 'قبر', 'اخره', 'جنازه', 'عزاء', 'وفيات',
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

// === Curated topic layer: emotional/acute topics routed first, lexical fallback later ===
const TOPIC_DEFS = [
  // sleep: 2:255 + #1735; more 1734, 465, 78:9
  {
    triggers: ['نوم', 'ارق', 'مسهد', 'سهر', 'سهران', 'انام', 'نائم', 'نعسان', 'مش قادر انام', 'عايز أنام'],
    quranKey: [2, 255],
    hadithNumber: 1735,
    more: [1734, 465, 78 * 1000 + 9],
    priority: 0,
  },
  // waswasah: 114:4 + #82; more 7:200, 23:97/98, 41:36, 83
  {
    triggers: ['وسواس', 'وسواسيات', 'تفكير زائد', 'اوف', 'اوفة', 'رقية', 'رقية شر'],
    quranKey: [114, 4],
    hadithNumber: 82,
    more: [7 * 1000 + 200, 23 * 1000 + 97, 23 * 1000 + 98, 41 * 1000 + 36, 83],
    priority: 1,
  },
  // illness: 26:80 + #1414; more 17:82, 21:83, 1415, 1417
  {
    triggers: ['مرض', 'مريض', 'وجع', 'سقم', 'اشفي', 'شفاني', 'مستشفى', 'دكتور', 'دواء', 'مرتض'],
    quranKey: [26, 80],
    hadithNumber: 1414,
    more: [17 * 1000 + 82, 21 * 1000 + 83, 1415, 1417],
    priority: 2,
  },
  // death: 2:156 + #533; more 2:157, 3:185, 531, 1663
  {
    triggers: ['موت', 'ميت', 'مات', 'وفاة', 'قبر', 'اخره', 'جنازه', 'عزاء'],
    quranKey: [2, 156],
    hadithNumber: 533,
    more: [2 * 1000 + 157, 3 * 1000 + 185, 531, 1663],
    priority: 3,
  },
  // fajr: 17:78 + #380; more 367, 369, 383, 2:238
  {
    triggers: ['فجر', 'صلاة الفجر'],
    quranKey: [17, 78],
    hadithNumber: 380,
    more: [367, 369, 383, 2 * 1000 + 238],
    priority: 4,
  },
  // prayer: 29:45 + #52; more 381, 275, 23:2, 2:45
  {
    triggers: ['صلاة', 'فرض', 'تقصير', 'مسجد'],
    quranKey: [29, 45],
    hadithNumber: 52,
    more: [381, 275, 23 * 1000 + 2, 2 * 1000 + 45],
    priority: 5,
  },
  // study/exam: 20:114 + #615; more 94:6, 58:11, 39:9, 627
  {
    triggers: ['دراسة', 'امتحان', 'مذاكرة', 'جامعة', 'مدرسة'],
    quranKey: [20, 114],
    hadithNumber: 615,
    more: [94 * 1000 + 6, 58 * 1000 + 11, 39 * 1000 + 9, 627],
    priority: 6,
  },
  // anger: 3:134 + #1676; more 41:34, 7:199, 1500, 3:159
  {
    triggers: ['غضب', 'غضبان', 'تعصب', 'تعصبي'],
    quranKey: [3, 134],
    hadithNumber: 1676,
    more: [41 * 1000 + 34, 7 * 1000 + 199, 1500, 3 * 1000 + 159],
    priority: 7,
  },
  // envy/evil eye: 113:5 + #1411; more 68:51, 1418, 1419, 12:67
  {
    triggers: ['عين', 'حاسد', 'حاسديه', 'وسواس'],
    quranKey: [113, 5],
    hadithNumber: 1411,
    more: [68 * 1000 + 51, 1418, 1419, 12 * 1000 + 67],
    priority: 8,
  },
  // repentance: 39:53 + #1748; more 1747, 1729, 1760, 1754, 25:70, 2:160
  {
    triggers: ['توبة', 'تاب', 'رجع', 'رجعة', 'استغفار', 'غفران'],
    quranKey: [39, 53],
    hadithNumber: 1748,
    more: [1747, 1729, 1760, 1754, 25 * 1000 + 70, 2 * 1000 + 160],
    priority: 9,
  },
  // gratitude: 14:7 + #1727 (best available Bukhari fit); more 1725, 736, 2:152, 16:18
  {
    triggers: ['شكر', 'حمد', 'نعمه', 'امتنان', 'فضل'],
    quranKey: [14, 7],
    hadithNumber: 1727,
    more: [1725, 736, 2 * 1000 + 152, 16 * 1000 + 18],
    priority: 10,
  },
  // tawakkul: 65:3 + #131 (contains "وعلى ربهم يتوكلين"); more 3:159, 8:49, 65:2, 627, 613, 1657
  {
    triggers: ['توكل', 'توكلي', 'على الله'],
    quranKey: [65, 3],
    hadithNumber: 131,
    more: [3 * 1000 + 159, 8 * 1000 + 49, 65 * 1000 + 2, 627, 613, 1657],
    priority: 11,
  },
  // rizq: 11:6 + #628; more 1657, 65:3, 51:22, 613
  {
    triggers: ['رزق', 'رزقي', 'فلوس', 'فقر', 'فقير', 'مصاريف', 'ديون'],
    quranKey: [11, 6],
    hadithNumber: 628,
    more: [1657, 65 * 1000 + 3, 51 * 1000 + 22, 613],
    priority: 12,
  },
  // decisions: 3:159 + #1715; more 2:216, 18:24, 440, 1713
  {
    triggers: ['قرار', 'قرارات', 'استخارة', 'توتر'],
    quranKey: [3, 159],
    hadithNumber: 1715,
    more: [2 * 1000 + 216, 18 * 1000 + 24, 440, 1713],
    priority: 13,
  },
  // hope: 94:6 + #1713; more 94:5, 12:87, 65:4, 1728
  {
    triggers: ['امل', 'تفاؤل', 'مستقبل'],
    quranKey: [94, 6],
    hadithNumber: 1713,
    more: [94 * 1000 + 5, 12 * 1000 + 87, 65 * 1000 + 4, 1728],
    priority: 14,
  },
  // oppression: 22:60 + #1667; more 42:40, 42:41, 3:134, 85
  {
    triggers: ['اضطهاد', 'جحود', 'مظلوم', 'انتصار'],
    quranKey: [22, 60],
    hadithNumber: 1667,
    more: [42 * 1000 + 40, 42 * 1000 + 41, 3 * 1000 + 134, 85],
    priority: 15,
  },
  // marriage: 30:21 + #934; more 4:19, 25:74, 1500, 65:6
  {
    triggers: ['زواج', 'زوج', 'زوجتي', 'بنت', 'عريس'],
    quranKey: [30, 21],
    hadithNumber: 934,
    more: [4 * 1000 + 19, 25 * 1000 + 74, 1500, 65 * 1000 + 6],
    priority: 16,
  },
  // parents: 17:23 + #52; more 17:24, 31:14, 46:15, 55, 57
  {
    triggers: ['والد', 'والدي', 'والدتي', 'بر', 'عقوق'],
    quranKey: [17, 23],
    hadithNumber: 52,
    more: [17 * 1000 + 24, 31 * 1000 + 14, 46 * 1000 + 15, 55, 57],
    priority: 17,
  },
  // family/kinship: 13:21 + #1655; more 16:90, 4:1, 1656, 1657
  {
    triggers: ['اهل'],
    quranKey: [13, 21],
    hadithNumber: 1655,
    more: [16 * 1000 + 90, 4 * 1000 + 1, 1656, 1657],
    priority: 18,
  },
  // loneliness: 57:4 + #1713; more 50:16, 9:40, 1667
  {
    triggers: ['وحده', 'وحيد', 'وحيده', 'لوحدي', 'مستوحش'],
    quranKey: [57, 4],
    hadithNumber: 1713,
    more: [50 * 1000 + 16, 9 * 1000 + 40, 1667],
    priority: 19,
  },
  // patience: 2:153 + #627; more 533, 94:6, 39:10, 2:45, 531
  {
    triggers: ['صبر', 'متضايق', 'زعل', 'مكتئب', 'كرب'],
    quranKey: [2, 153],
    hadithNumber: 627,
    more: [533, 94 * 1000 + 6, 39 * 1000 + 10, 2 * 1000 + 45, 531],
    priority: 20,
  },
  // jannah: 3:133 + #1798; more 3:136, 13:35, 1799, 16:32
  {
    triggers: ['جنة', 'بستان'],
    quranKey: [3, 133],
    hadithNumber: 1798,
    more: [3 * 1000 + 136, 13 * 1000 + 35, 1799, 16 * 1000 + 32],
    priority: 21,
  },
  // dua: 2:186 + #434; more 40:60, 1715, 1737, 7:55, 1723
  {
    triggers: ['دعاء', 'ادع', 'رب', 'ربي'],
    quranKey: [2, 186],
    hadithNumber: 434,
    more: [40 * 1000 + 60, 1715, 1737, 7 * 1000 + 55, 1723],
    priority: 22,
  },
  // dhikr: 2:152 + #1725; more 13:28, 33:41, 1727, 1728, 1724, 1726
  {
    triggers: ['ذكر', 'اذكر', 'تسبح'],
    quranKey: [2, 152],
    hadithNumber: 1725,
    more: [13 * 1000 + 28, 33 * 1000 + 41, 1727, 1728, 1724, 1726],
    priority: 23,
  },
  // comfort: 13:28 + #1741; more 864, 2:286, 94:5, 12:87, 1667, 1732
  {
    triggers: ['طمأن', 'طمأنه', 'طمأنينة', 'سكينة', 'ريحان'],
    quranKey: [13, 28],
    hadithNumber: 1741,
    more: [864, 2 * 1000 + 286, 94 * 1000 + 5, 12 * 1000 + 87, 1667, 1732],
    priority: 24,
  },
  // Surah Al-Ikhlas: 112:1-4
  {
    triggers: ['سورة الإخلاص', 'سورة الاخلاص', 'اخلاص', 'الإخلاص'],
    quranKey: [112, 1],
    hadithNumber: 1727,  // #1727 mentions "كلمات خفيفات" related to ikhlas
    more: [1725, 736, 2 * 1000 + 152, 16 * 1000 + 18],
    priority: 26,
  },
]

// Topics are checked in priority order (lowest number first); the first match wins.
// Triggers are normalized once at module load, and phrases are matched on word boundaries.
const TOPICS = TOPIC_DEFS
  .map((def, index) => ({
    ...def,
    priority: def.priority ?? index,
    triggers: [...new Set(def.triggers.map(normalizeArabic).filter(Boolean))],
  }))
  .sort((a, b) => a.priority - b.priority)

function triggerMatchesToken(trigger, token) {
  if (token === trigger) return true
  // Allow short Arabic suffixes (e.g. "نومي", "مكتئبه") without opening the door to
  // unrelated words that merely start with the same letters.
  if (trigger.length >= 3 && token.length > trigger.length && token.startsWith(trigger)) {
    return token.length - trigger.length <= 2
  }
  return false
}

function matchTopic(normalizedQuery) {
  if (!normalizedQuery) return null
  const paddedQuery = ` ${normalizedQuery} `
  const tokens = normalizedQuery.split(' ')
  const forms = new Set()
  for (const token of tokens) {
    forms.add(token)
    const base = baseForm(token)
    if (base !== token) forms.add(base)
  }

  for (const topic of TOPICS) {
    for (const trigger of topic.triggers) {
      if (trigger.includes(' ')) {
        if (paddedQuery.includes(` ${trigger} `)) return topic
      } else {
        for (const form of forms) {
          if (triggerMatchesToken(trigger, form)) return topic
        }
      }
    }
  }
  return null
}

// ===== searchAnswer: curated pair + curated extras + lexical fill =====
// Returns fully hydrated corpus items so the UI can render the cards directly.
export function searchAnswer(engine, query, limit = 24) {
  const analysis = analyzeQuery(query)
  const results = []
  const seen = new Set()

  const add = (item) => {
    if (!item || results.length >= limit) return
    const key = item.type === 'quran'
      ? `q-${item.surah}-${item.ayah}`
      : `h-${item.number}`
    if (seen.has(key)) return
    seen.add(key)
    results.push(item)
  }

  // Curated "more" refs are encoded as surah*1000+ayah for Quran and as the plain
  // hadith number otherwise. Quran keys are always above 2000 (2:45 and up), while
  // hadith numbers stop at 1906.
  const addRef = (ref) => {
    if (ref > 2000) add(engine.quranRef([Math.floor(ref / 1000), ref % 1000]))
    else add(engine.hadithRef(ref))
  }

  const topic = matchTopic(analysis.normalizedQuery)
  if (topic) {
    if (topic.quranKey) add(engine.quranRef(topic.quranKey))
    if (topic.hadithNumber !== null && topic.hadithNumber !== undefined) add(engine.hadithRef(topic.hadithNumber))
    for (const ref of topic.more || []) addRef(ref)
    for (const item of engine.search(query, limit)) add(item)
    return results
  }

  // Lexical fallback: always surface one verse and one hadith first, then the rest.
  const lexical = engine.search(query, limit)
  add(lexical.find((item) => item.type === 'quran') || engine.search(query, 1, 'quran')[0])
  add(lexical.find((item) => item.type === 'hadith') || engine.search(query, 1, 'hadith')[0])
  for (const item of lexical) add(item)
  return results
}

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
    match: ['anxi', 'anxiety', 'anxious', 'worry', 'worri', 'stress', 'distress', 'depress', 'sad', 'sadness', 'grief', 'sorrow', 'unhappy', 'upset', 'overwhelm', 'lonely', 'alone', 'fear', 'afraid', 'scared', 'panic', 'hopeless', 'despair'],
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
  const quranByKey = new Map()
  const hadithByNumber = new Map()
  for (const doc of docs) {
    const item = doc.item
    if (item.type === 'quran') quranByKey.set(item.surah * 1000 + item.ayah, item)
    else if (item.type === 'hadith') hadithByNumber.set(item.number, item)
  }
  const quranRef = (key) => (key ? quranByKey.get(key[0] * 1000 + key[1]) || null : null)
  const hadithRef = (number) => (number === null || number === undefined ? null : hadithByNumber.get(number) || null)

  function search(query, limit = 12, type = null) {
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
      if (type && doc.item.type !== type) continue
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

  return { search, size: docs.length, quranRef, hadithRef }
}
