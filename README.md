# إعلان ستوديو (I3lan Studio) / I3lan Studio

![screenshot](docs/screenshot.png)

---

## العربية

### ما هو المشروع

نموذج أولي لواجهة بتعمل إعلانات قصيرة للمنتجات: ترفع صورة المنتج، تختار قالب، تكتب النصوص، وتشوف المعاينة الحية، وبعدها تصدّر فيديو. كل حاجة في المتصفح، بدون سيرفر وبدون تثبيت، والملف بيتفتح مباشرة.

الصورة اللي فوق من التشغيل الفعلي في Chrome: معاينة 9:16 بقالب «لوكس»، والنموذج على اليمين (صورة المنتج، القالب، النص، السعر، زرار الإجراء، الإخراج).

### اللي بيعمل

- رفع صورة المنتج، وأربع قوالب (مينيمال، رمضان، عرض قوي، لوكس).
- حقول النص: اسم المتجر، العنوان، سطر فرعي، السعر، زرار الإجراء.
- زرار «توليد نصوص بالـ AI»: بيستخدم أي نقطة نهاية متوافقة مع OpenAI تحددها أنت في الإعدادات مع مفتاحك. لو ما فيش نقطة نهاية أو مفتاح، بيرجع لنصوص جاهزة محلية ومكتوب في الحالة إن مافيش مفتاح.
- إخراج: مقاس (9:16 ريلز أو تيك توك، ومقاسات تانية)، جودة 720p، مدة، وموسيقى.
- معاينة حية، وتصدير فيديو من نفس المتصفح عبر MediaRecorder (webm)، وتصدير صورة PNG من الإطار الحالي.
- عربي وإنجليزي مع تبديل فوري، وسجل أحداث داخل الواجهة، وإعدادات محفوظة في المتصفح.

### التشغيل

```bash
# بدون تثبيت وبدون سيرفر
open index.html          # أو افتح الملف في المتصفح

# أو على خادم محلي
python3 -m http.server 8080
```

لو عايز التوليد بالـ AI: الإعدادات، ثم اكتب عنوان النقطة (مثلًا مزود متوافق مع OpenAI) واسم الموديل، والمفتاح بيتحفظ في جلسة المتصفح بس.

### اللي اتجرّب واللي ما اتجرّبش

اتجرّب هنا في 12 ديسمبر 2026 في Chrome headless:

- فتح `index.html` على خادم محلي، والصفحة رندرت بالكامل: المعاينة، القوالب، النموذج، إعدادات الإخراج. الصورة فوق من الجلسة دي.

ما اتجرّبش:

- تصدير فيديو فعلي (تسجيل MediaRecorder) في الجلسة دي، فما عنديش ملف ناتج للتأكيد.
- أي نداء حقيقي لنقطة نهاية AI، مافيش مفتاح ولا مزود في بيئة التشغيل.
- المتصفحات غير Chrome، ولا الموبايل.
- مافيش محرك توليد فيديو بالذكاء الاصطناعي جوه المشروع. اللي موجود معاينة على canvas وتسجيل للشاشة، والنصوص بس هي اللي ممكن تيجي من موديل.

### الملفات الجاهزة على Drive

https://drive.google.com/drive/folders/1gRehmpX_06CtMvEQs2xl3zV4uzqhPza3

- `i3lan-studio-prototype.zip` نسخة النموذج

---

## English

### What this is

A prototype interface for making short product ads: upload a product photo, pick a template, write the copy, watch a live preview, then export a video. Everything runs in the browser with no server and no install, straight from the file.

The image above is a real run in Chrome: a 9:16 preview on the "luxury" template, with the form on the right (product image, template, copy, price, call to action, output).

### What works

- Product image upload and four templates (minimal, Ramadan, hard offer, luxury).
- Copy fields: store name, headline, subline, price, call to action.
- A "generate copy with AI" button that calls any OpenAI-compatible endpoint you set in settings with your own key. With no endpoint or key it falls back to local built-in copy and says so in the status line.
- Output settings: aspect (9:16 reels or TikTok, and other sizes), 720p quality, duration, and music.
- A live preview, an in-browser video export through MediaRecorder (webm), and a PNG export of the current frame.
- Arabic and English with instant switching, an in-app event log, and settings kept in the browser.

### How to run

```bash
# no install and no server
open index.html          # or open the file in a browser

# or on a local server
python3 -m http.server 8080
```

For AI copy: open settings, enter the endpoint (for example an OpenAI-compatible provider) and the model name. The key is kept in the browser session only.

### What was tested and what was not

Tested here on December 12, 2026, in headless Chrome:

- Opened `index.html` from a local server and the page rendered fully: preview, templates, form, output settings. The image above is that session.

Not tested:

- An actual video export (MediaRecorder recording) in this session, so there is no output file to point at.
- Any real call to an AI endpoint. There is no key or provider in this environment.
- Browsers other than Chrome, and mobile.
- There is no AI video generation engine in the project. What exists is a canvas preview and a screen recording, and only the copy can come from a model.

### Files on Drive

https://drive.google.com/drive/folders/1gRehmpX_06CtMvEQs2xl3zV4uzqhPza3

- `i3lan-studio-prototype.zip`: the prototype build
