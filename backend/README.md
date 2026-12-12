# خدمة الذكاء الاصطناعي لدبّرها

هذه خدمة خلفية مستقلة عن واجهة GitHub Pages. مفتاح OpenAI لا يوضع في المتصفح ولا في هذا المستودع.

## قبل التشغيل
1. افتح Cloudflare من Safari وسجّل الدخول أو أنشئ حساباً.
2. افتح Workers & Pages ثم Create application ثم Create Worker، وسمّه `dabbirha-ai-api`.
3. انشر الكود الموجود في `backend/worker.js` داخل محرر Worker، أو اربط مستودع GitHub مع مجلد `backend` واجعل أمر النشر `npx wrangler deploy`.
4. أضف المفتاح من إعدادات Worker > Settings > Variables and Secrets كـ Secret باسم `OPENAI_API_KEY`. لا ترسله في المحادثة ولا تضعه في GitHub.
5. تأكد من وجود المتغير `ALLOWED_ORIGIN=https://saad055561-beep.github.io`.
6. اختبر `https://YOUR-WORKER.workers.dev/health` ويجب أن يرجع `{"ok":true}`.
7. انسخ عنوان Worker الأساسي، ثم ضعه في `ai-config.js` كقيمة `https://YOUR-WORKER.workers.dev` بدلاً من النص الفارغ، ثم احفظ الملف في فرع التطوير.

## نشر Wrangler من جهاز محلي
من مجلد backend:
```sh
npx wrangler deploy
npx wrangler secret put OPENAI_API_KEY
```

## الأمان
- المفتاح محفوظ في Cloudflare Secret وليس في ملفات الموقع.
- CORS يسمح فقط بنطاق GitHub Pages المحدد.
- يوجد حد طلبات مبدئي لكل عنوان IP، وحد لحجم الطلب وطول السؤال.
- لا يتم تخزين استجابات OpenAI (`store:false`).
- حد الطلبات داخل ذاكرة Worker حماية أولية best-effort فقط؛ قبل الإطلاق العام فعّل Cloudflare Rate Limiting على المسار `/api/recommend`، لأن CORS وحده لا يمنع الطلبات المباشرة من خارج المتصفح.
- فعّل حدود الإنفاق والتنبيهات في مشروع OpenAI وراقب الاستخدام.
