// Every text the user sees, in one file: edit wording or translate here, not in the code.
// The only exceptions are <title> and the description in index.html (search engines read them before any script runs).
// index.html points at a key with data-t (text), data-t-placeholder, data-t-aria-label or data-t-title.
// A plain script instead of JSON, so opening index.html without a server still works.
window.Hasad = window.Hasad || {};

Hasad.t = {
  // page
  appName: 'حصاد',
  lead: 'إنجازاتك. صورك. ستوري واحد.',
  name: 'اسمك',
  nameExample: 'مثال: سارة',
  year: 'السنة',
  note: 'وش هدفك للسنة الجاية؟ (اختياري)',
  noteExample: 'مثال: أطلق مشروعي وأبني حوله مجتمع!',
  theme: 'ألوان الستوري',
  themeNavy: 'كحلي',
  themeBlue: 'أزرق',
  themeBlack: 'أسود',
  themeLight: 'فاتح',
  items: 'إنجازاتك',
  empty: 'وش أول إنجاز؟',
  add: 'أضف إنجاز',
  sample: 'عبّي مثال',
  clear: 'امسح الكل',
  clearSure: 'متأكد؟ اضغط مرة ثانية',
  lightMode: 'الوضع الفاتح',
  darkMode: 'الوضع الداكن',
  footer: 'مشروع مفتوح المصدر من مجتمع',
  hashtag: '#من_مبرمج_واحد_إلى_مجتمع_واسع',

  // achievement list
  countOf: (n, max) => `${n} من ${max}`,
  itemExample: 'وش أنجزت؟ مثال: أطلقت أول مشروع مفتوح المصدر',
  itemLabel: (n) => `الإنجاز رقم ${n}`,
  month: 'الشهر',
  monthOptional: 'الشهر (اختياري)',
  photoTitle: 'صورة اختيارية',
  photoAdd: 'أرفق صورة',
  itemDelete: 'احذف الإنجاز',
  sampleName: 'سارة',
  sampleItems: [
    // [title, month 0-11]
    ['أطلقت أول مشروع مفتوح المصدر على GitHub', 1],
    ['أول مساهمة لي اندمجت في مشروع كبير', 3],
    ['قدّمت ورشة عن Git لزملائي', 4],
    ['خلصت دورة كاملة في تطوير الواجهات', 6],
    ['ساعدت 5 مبرمجين جدد في أول Pull Request', 8],
    ['انضميت لمجتمع ACROSS', 11],
  ],

  // preview and export
  preview: 'معاينة الحصاد',
  screenPrev: 'الشاشة السابقة',
  screenNext: 'الشاشة التالية',
  close: 'إغلاق',
  prev: 'السابقة',
  next: 'التالية',
  play: 'تشغيل',
  pause: 'إيقاف مؤقت',
  playFull: 'شغّل الستوري',
  exportVideo: 'صدّر فيديو للستوري',
  exportImage: 'صدّر الشاشة صورة',
  save: 'حفظ',
  share: 'مشاركة',
  shareTitle: 'حصادي',

  // status messages
  saveFailed: 'ما قدرنا نحفظ في المتصفح. التعديلات بتضيع لو قفلت الصفحة.',
  noStorage: 'التخزين المحلي غير متاح هنا. تقدر تجرّب، بس البيانات ما بتنحفظ.',
  photoLoading: 'نجهّز الصورة…',
  photoFailed: 'ما قدرنا نقرأ الصورة. جرّب JPG أو PNG.',
  sampleAdded: 'أضفنا مثال. عدّله بإنجازاتك أو امسحه.',
  imageReady: (n) => `صورة الشاشة ${n} جاهزة`,
  imageFailed: 'صار خطأ في تصدير الصورة.',
  recording: 'جاري التسجيل…',
  videoReady: (ext) => `الفيديو جاهز (${ext})`,
  videoUnsupported: 'متصفحك ما يدعم تسجيل الفيديو',
  videoWebm: 'الأفضل استخدام Safari أو Chrome لتصدير الفيديو MP4.',
  videoHidden: 'وقفنا التسجيل لأنك طلعت من الصفحة. خلك فيها لين يخلص التسجيل.',
  videoFailed: 'ما قدرنا نسجّل الفيديو في هذا المتصفح.',

  // story screens
  months: [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ],
  storyYearOf: 'حصاد سنة',
  storyName: (name) => (name ? `سنة ${name}` : 'سنتي'),
  storyMonths: 'الأشهر اللي أنجزت فيها',
  storyDone: 'أنجزت هذي السنة',
  storyCount: (n) => (n === 1 ? 'إنجاز' : n === 2 ? 'إنجازين' : n <= 10 && n > 2 ? 'إنجازات' : 'إنجاز'),
  storyStep: 'وكل واحد منها خطوة لقدّام',
  storyHighlights: 'أبرز محطاتك',
  storyUntitled: 'إنجاز بدون عنوان',
  storyGoal: (year) => `وفي ${year}…`,
  storyFrom: 'من مبرمج واحد',
  storyTo: 'إلى مجتمع واسع',
  storyMake: 'اصنع حصادك',
};

// Puts the texts into index.html; called once, at the end of its body.
Hasad.fillText = () => {
  document.querySelectorAll('[data-t]').forEach((el) => {
    el.textContent = Hasad.t[el.dataset.t];
  });
  ['placeholder', 'aria-label', 'title'].forEach((attr) => {
    document
      .querySelectorAll(`[data-t-${attr}]`)
      .forEach((el) => el.setAttribute(attr, Hasad.t[el.getAttribute(`data-t-${attr}`)]));
  });
};
