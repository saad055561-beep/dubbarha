# خدمة الذكاء الاصطناعي لدبّرها

هذه خدمة خلفية مستقلة عن واجهة GitHub Pages. مفتاح OpenAI لا يوضع في المتصفح ولا في هذا المستودع.

## إعداد Cloudflare من دون لمس النسخة القديمة

### 1) ربط المستودع
1. افتح Cloudflare Dashboard ثم **Workers & Pages**.
2. اختر **Create application** ثم **Workers** ثم **Import a repository** (قد تختلف التسمية قليلاً).
3. اختر حساب GitHub `saad055561-beep` والمستودع `dubbarha`.
4. اختر فرع التطوير فقط: `develop/dabbirha-ai`. لا تختَر `main`.
5. اجعل **Root directory** هو `backend`.
6. اترك **Build command** فارغاً، واجعل **Deploy command** هو `npx wrangler deploy`.
7. اسم Worker يجب أن يبقى `dabbirha-ai-api` لمطابقته مع `backend/wrangler.toml`.
8. احفظ الإعدادات وانشر. لا يؤدي ذلك إلى نشر GitHub Pages أو تغيير `main`.

إذا كان Worker قد أُنشئ مسبقاً: افتحه ثم **Settings > Builds > Connect**، واربط المستودع نفسه واضبط الفرع ومجلد الجذر والأمر كما سبق.

### 2) إضافة مفتاح OpenAI بأمان
1. افتح Worker المسمى `dabbirha-ai-api`.
2. افتح **Settings > Variables and Secrets**.
3. أضف Secret باسم `OPENAI_API_KEY` والصق قيمة مفتاح API في Cloudflare فقط.
4. تأكد أن `ALLOWED_ORIGIN` مضبوط على `https://saad055561-beep.github.io`.
5. لا تضع المفتاح في GitHub أو `ai-config.js` أو المحادثة. اشتراك ChatGPT لا يتضمن رصيد API تلقائياً؛ فوترة API منفصلة.

### 3) اختبار الخدمة وربط الواجهة
1. بعد نجاح النشر، افتح `https://YOUR-WORKER.workers.dev/health`؛ المتوقع `{"ok":true,"service":"dabbirha-ai"}`.
2. انسخ النطاق الأساسي فقط، مثل `https://dabbirha-ai-api.<account>.workers.dev`.
3. حدّث `ai-config.js` في فرع `develop/dabbirha-ai` ليصبح:
   ```js
   window.DABBIRHA_AI_ENDPOINT = 'https://YOUR-WORKER.workers.dev';
   ```
4. اختبر البحث الذكي من معاينة التطوير. لا يُعلن أن الاتصال الفعلي جاهز قبل نجاح اختبار الصحة وطلب توصية حقيقي.

## إعدادات الحماية قبل الإطلاق العام
- المفتاح محفوظ في Cloudflare Secret وليس في ملفات الموقع.
- CORS يسمح فقط بنطاق GitHub Pages المحدد.
- يوجد حد أولي لحجم الطلب وطول السؤال، وحد طلبات داخل ذاكرة Worker؛ هذا الحد الأخير best-effort وليس حماية موزعة مضمونة.
- فعّل Cloudflare Rate Limiting على المسار `/api/recommend` قبل فتح الخدمة للعامة.
- فعّل حدود الإنفاق والتنبيهات في مشروع OpenAI وراقب الاستخدام.
- استجابات OpenAI تطلب `store:false`.
- لا تُدمج فرع التطوير إلى `main` قبل مراجعة المعاينة والاختبارات وموافقة صاحب المشروع.

## نشر Wrangler من جهاز محلي (بديل)
من مجلد `backend`:
```sh
npx wrangler deploy
npx wrangler secret put OPENAI_API_KEY
```
