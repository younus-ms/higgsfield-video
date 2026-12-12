/* ============================================================
   i18n.js — كل نصوص الواجهة عربي/إنجليزي + اتجاه الصفحة
   All UI strings in Arabic and English, plus document direction.
   Add a key here and use it in HTML as data-i18n="key",
   or in JS as t('key').
   ============================================================ */
const I18N = {
  ar: {
    appName: 'إعلان ستوديو',
    tagline: 'استوديو إعلانات عربي: صورة منتج تتحول فيديو جاهز للنشر',
    credits: 'الرصيد',
    creditsShort: 'كريديت',
    settings: 'الإعدادات',
    s1: 'صورة المنتج', s2: 'القالب', s3: 'النص الإعلاني', s4: 'الإخراج',
    dropHint: 'اسحب صورة المنتج هنا أو اضغط للاختيار',
    dropSub: 'PNG أو JPG، يفضل خلفية بسيطة',
    fBrand: 'اسم المتجر', fHeadline: 'العنوان الرئيسي', fSub: 'سطر فرعي',
    fPrice: 'السعر / العرض', fCta: 'زر الإجراء',
    aiCopy: 'توليد نصوص بالـ AI',
    format: 'المقاس', quality: 'الجودة', duration: 'المدة', music: 'الموسيقى',
    mUpbeat: 'حماسية', mCalm: 'هادئة', mOriental: 'شرقية', mNone: 'بدون',
    cost: 'تكلفة التوليد', generate: 'توليد الفيديو',
    preview: 'المعاينة', previewPlay: 'معاينة متحركة', stop: 'إيقاف',
    download: 'تحميل الفيديو', poster: 'تحميل صورة الغلاف', saveProject: 'حفظ في المكتبة',
    tabLibrary: 'المكتبة', tabLogs: 'السجل', tabCredits: 'الرصيد والباقات', tabHelp: 'دليل الاستخدام',
    libraryHint: 'كل مشروع محفوظ هنا مع إعداداته، تقدر تعيد توليده بأي تعديل.',
    logsHint: 'سجل تفصيلي لكل خطوة داخل البرنامج. قابل للتصدير.',
    exportJson: 'تصدير JSON', exportCsv: 'تصدير CSV', clearAll: 'مسح الكل',
    logTime: 'الوقت', logLevel: 'النوع', logAction: 'الحدث', logDetail: 'التفاصيل',
    ledger: 'حركة الرصيد', ledgerReason: 'السبب', ledgerDelta: 'التغيير', ledgerBalance: 'الرصيد بعد',
    helpHowTitle: 'كيف تستخدم البرنامج',
    help1: 'ارفع صورة المنتج (يفضل خلفية سادة).',
    help2: 'اختر القالب والمقاس، واكتب النص أو دعه يولّد بالـ AI.',
    help3: 'اضغط توليد الفيديو، وانتظر حتى تنتهي المعاينة الحية.',
    help4: 'حمّل الفيديو (WebM) أو صورة الغلاف، واحفظ المشروع للمكتبة.',
    helpLimitsTitle: 'حدود النسخة التجريبية',
    helpLimits: 'التوليد هنا محلي داخل المتصفح (محرك القوالب + موسيقى مولّدة صوتياً). ربط موديلات الفيديو الحقيقية (Kling / Seedance / Veo) يتم عبر مزوّد API وتُضاف في نسخة الإنتاج. النص العربي يُرسم بخط حقيقي مع تشكيل صحيح، وليس داخل الموديل.',
    helpPrivacyTitle: 'الخصوصية والأمان',
    helpPrivacy: 'الصور والنصوص لا تُرسل لأي سيرفر. مفتاح الـ API (لو أضفته) يُحفظ في جلسة المتصفح فقط، ويُستخدم مع العنوان الذي تحدده أنت.',
    setLang: 'اللغة الافتراضية', setEndpoint: 'عنوان API متوافق مع OpenAI (اختياري)',
    setModel: 'اسم الموديل', setKey: 'مفتاح API (يُحفظ للجلسة فقط)',
    setHint: 'لو لم تضف مفتاحاً، يعمل مولّد النصوص من بنك نصوص جاهز داخل البرنامج.',
    save: 'حفظ', cancel: 'إلغاء',
    footNote: 'إعلان ستوديو — نموذج أولي (Prototype) بُني لصالح Mohamed Salem',
    /* runtime messages */
    needImg: 'ارفع صورة المنتج أولاً.',
    generating: 'جاري التوليد…',
    done: 'تم التوليد. حمّل الفيديو أو احفظه في المكتبة.',
    noCredits: 'الرصيد غير كافٍ. ارفع الباقة من تبويب «الرصيد والباقات».',
    saved: 'تم حفظ المشروع في المكتبة.',
    deleted: 'تم حذف المشروع.',
    cleared: 'تم مسح السجل.',
    exported: 'تم تصدير الملف.',
    aiWorking: 'جاري توليد النصوص…',
    aiOk: 'تم توليد النصوص. عدّل ما تريد ثم ولّد الفيديو.',
    aiFail: 'تعذر الاتصال بالـ API، استخدمنا بنك النصوص المحلي.',
    aiNoKey: 'لا يوجد مفتاح API. استخدمنا بنك النصوص المحلي. (أضف مفتاحك من الإعدادات)',
    copyOk: 'تم نسخ النصوص المحلية.',
    planUpgraded: 'تم تفعيل الباقة (وضع تجريبي، بدون دفع).',
    recording: 'جاري التسجيل… لا تغلق الصفحة.',
    stopped: 'تم إيقاف التسجيل.',
    tplLux: 'لوكس', tplSale: 'عرض قوي', tplRamadan: 'رمضان', tplMinimal: 'مينيمال',
    planFree: 'مجاني', planPro: 'احترافي', planBiz: 'أعمال',
    mo: 'شهر',
    current: 'الباقة الحالية',
    upgrade: 'تفعيل الباقة',
    libEmpty: 'لا توجد مشاريع محفوظة بعد.',
    logsEmpty: 'لا يوجد سجل بعد.',
    needGen: 'ولّد الفيديو أولاً.',
    project: 'مشروع',
    delete: 'حذف', open: 'فتح',
    voiceNote: 'صوت إعلاني (مولّد داخل المتصفح) — للتجربة فقط'
  },
  en: {
    appName: 'I3lan Studio',
    tagline: 'Arabic-first ad studio: turn one product photo into a ready-to-post video',
    credits: 'Credits',
    creditsShort: 'credits',
    settings: 'Settings',
    s1: 'Product image', s2: 'Template', s3: 'Ad copy', s4: 'Output',
    dropHint: 'Drop the product photo here, or click to choose',
    dropSub: 'PNG or JPG, plain background works best',
    fBrand: 'Store name', fHeadline: 'Headline', fSub: 'Sub line',
    fPrice: 'Price / offer', fCta: 'Button text',
    aiCopy: 'Generate copy with AI',
    format: 'Format', quality: 'Quality', duration: 'Duration', music: 'Music',
    mUpbeat: 'Upbeat', mCalm: 'Calm', mOriental: 'Oriental', mNone: 'None',
    cost: 'Generation cost', generate: 'Generate video',
    preview: 'Preview', previewPlay: 'Animated preview', stop: 'Stop',
    download: 'Download video', poster: 'Download poster', saveProject: 'Save to library',
    tabLibrary: 'Library', tabLogs: 'Logs', tabCredits: 'Credits & plans', tabHelp: 'Guide',
    libraryHint: 'Every saved project keeps its settings so you can regenerate with edits.',
    logsHint: 'A detailed log of every step inside the app. Exportable.',
    exportJson: 'Export JSON', exportCsv: 'Export CSV', clearAll: 'Clear all',
    logTime: 'Time', logLevel: 'Level', logAction: 'Action', logDetail: 'Detail',
    ledger: 'Credit ledger', ledgerReason: 'Reason', ledgerDelta: 'Change', ledgerBalance: 'Balance after',
    helpHowTitle: 'How to use',
    help1: 'Upload the product photo (plain background works best).',
    help2: 'Pick a template and format, then type the copy or let AI write it.',
    help3: 'Hit Generate and watch the live preview render.',
    help4: 'Download the video (WebM) or the poster, and save the project to the library.',
    helpLimitsTitle: 'Prototype limits',
    helpLimits: 'Rendering happens locally in the browser (template engine + synthesised music). Real video models (Kling / Seedance / Veo) plug in through an API provider in the production build. Arabic text is drawn with a real font and correct shaping, never generated inside the model.',
    helpPrivacyTitle: 'Privacy and security',
    helpPrivacy: 'Images and copy never leave this device. An API key, if you add one, is kept in browser session storage and only sent to the endpoint you configure.',
    setLang: 'Default language', setEndpoint: 'OpenAI-compatible API base URL (optional)',
    setModel: 'Model name', setKey: 'API key (session only)',
    setHint: 'Without a key, the copywriter uses the built-in Arabic copy bank.',
    save: 'Save', cancel: 'Cancel',
    footNote: 'I3lan Studio — prototype built for Mohamed Salem',
    needImg: 'Upload a product image first.',
    generating: 'Generating…',
    done: 'Done. Download the video or save it to the library.',
    noCredits: 'Not enough credits. Activate a plan in the Credits tab.',
    saved: 'Project saved to the library.',
    deleted: 'Project deleted.',
    cleared: 'Logs cleared.',
    exported: 'File exported.',
    aiWorking: 'Writing copy…',
    aiOk: 'Copy generated. Edit anything, then generate the video.',
    aiFail: 'API unreachable, used the local copy bank instead.',
    aiNoKey: 'No API key. Used the local copy bank. (Add a key in Settings)',
    copyOk: 'Local copy generated.',
    planUpgraded: 'Plan activated (demo mode, no payment).',
    recording: 'Recording… keep this tab open.',
    stopped: 'Recording stopped.',
    tplLux: 'Luxury', tplSale: 'Big sale', tplRamadan: 'Ramadan', tplMinimal: 'Minimal',
    planFree: 'Free', planPro: 'Pro', planBiz: 'Business',
    mo: 'mo',
    current: 'Current plan',
    upgrade: 'Activate',
    libEmpty: 'No saved projects yet.',
    logsEmpty: 'No log entries yet.',
    needGen: 'Generate the video first.',
    project: 'Project',
    delete: 'Delete', open: 'Open',
    voiceNote: 'Voice bed generated in the browser — demo only'
  }
};

const LANG_KEY = 'i3lan.lang';
let LANG = localStorage.getItem(LANG_KEY) || 'ar';

function t(key){ return (I18N[LANG] && I18N[LANG][key]) || (I18N.ar[key]) || key; }

function applyLang(){
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.body.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (I18N[LANG] && I18N[LANG][k]) el.textContent = I18N[LANG][k];
  });
  const lb = document.getElementById('langBtn');
  if (lb) lb.textContent = LANG === 'ar' ? 'EN' : 'ع';
  const sl = document.getElementById('setLang');
  if (sl) sl.value = LANG;
  if (typeof onLangChanged === 'function') onLangChanged();
}
