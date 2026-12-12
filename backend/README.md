# خدمة الذكاء الاصطناعي لدبّرها

هذه خدمة خلفية مستقلة عن واجهة GitHub Pages. مفتاح OpenAI لا يوضع في المتصفح ولا في هذا المستودع.

## الحالة
- الكود موجود في هذا المجلد.
- النموذج الافتراضي هو `gpt-6-luna`، ويجب أن يكون متاحاً في مشروع OpenAI API المرتبط.
- النشر والاتصال الحي لا يُعدّان مكتملين حتى يظهر Worker بحالة ناجحة ويجتاز اختبار الصحة وطلب توصية فعلي.
- اشتراك ChatGPT لا يتضمن رصيد API تلقائياً؛ فوترة API منفصلة.

## إعداد Cloudflare بأمان

### إنشاء Worker أو ربط Worker موجود
1. افتح Cloudflare Dashboard ثم **Workers & Pages**.
2. لإنشاء خدمة: **Create application** ثم **Workers** ثم استيراد مستودع GitHub. ولخدمة موجودة: افتحها ثم **Settings > Builds > Connect**.
3. اختر الحساب `saad055561-beep` والمستودع `dubbarha`.
4. اختر فرع التطوير فقط: `develop/dabbirha-ai`. لا تختَر `main`.
5. اجعل **Root directory** هو `backend`.
6. اترك **Build command** فارغاً، واجعل **Deploy command** هو `npx wrangler deploy`.
7. اسم Worker يجب أن يكون `dabbirha-ai-api` لمطابقته مع `backend/wrangler.toml`.
8. احفظ الإعدادات وانشر أول مرة لإنشاء Worker. ستظل واجهة الذكاء الاصطناعي غير مفعّلة حتى إضافة السر؛ سيعيد المسار رسالة إعداد ناقص بدلاً من كشف أي مفتاح.
9. أضف السر الموضح أدناه من إعدادات Worker ثم انشر التغيير. هذا لا يغيّر فرع `main` ولا ينشر GitHub Pages.

### إضافة مفتاح OpenAI كـ Secret
1. افتح Worker المسمى `dabbirha-ai-api`.
2. افتح **Settings > Variables and Secrets** ثم **Add**.
3. اختر النوع **Secret**.
4. الاسم: `OPENAI_API_KEY`.
5. أدخل مفتاح API في Cloudflare مباشرة، ثم احفظ/انشر.
6. لا ترسل المفتاح في المحادثة، ولا تحفظه في GitHub أو `ai-config.js` أو ملفات الموقع.

### اختبار الخدمة
1. افتح `https://YOUR-WORKER.workers.dev/health`؛ المتوقع `{"ok":true,"service":"dabbirha-ai"}`.
2. انسخ النطاق الأساسي فقط، مثل `https://dabbirha-ai-api.<account>.workers.dev`.
3. حدّث `ai-config.js` في فرع `develop/dabbirha-ai` ليصبح:
   ```js
   window.DABBIRHA_AI_ENDPOINT = 'https://YOUR-WORKER.workers.dev';
   ```
4. اختبر طلب توصية فعلياً من معاينة التطوير. لا يُعلن أن الذكاء الاصطناعي الحي جاهز قبل نجاح الاختبارين.

## إعدادات الحماية قبل الإطلاق
- المفتاح محفوظ في Cloudflare Secret وليس في المتصفح أو Git.
- CORS يسمح فقط بنطاق GitHub Pages المحدد.
- يوجد حد لحجم الطلب وطول السؤال، وحد طلبات أولي داخل ذاكرة Worker؛ هذا الحد الأخير best-effort وليس حماية موزعة مضمونة.
- فعّل Cloudflare Rate Limiting على المسار `/api/recommend` قبل فتح الخدمة للعامة.
- فعّل حدود الإنفاق والتنبيهات في مشروع OpenAI وراقب الاستخدام.
- استجابات OpenAI تطلب `store:false`.
- لا تدمج فرع التطوير إلى `main` ولا تغيّر إعداد نشر الموقع قبل الاختبار وموافقة صاحب المشروع.

## نشر بديل من جهاز محلي
من مجلد `backend`، أنشئ Worker أولاً ثم أضف السر (الأمر الثاني ينشئ إصداراً جديداً بعد حفظ السر):
```sh
npx wrangler deploy
npx wrangler secret put OPENAI_API_KEY
```
