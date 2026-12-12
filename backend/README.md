# خدمة الذكاء الاصطناعي لدبّرها

هذه خدمة خلفية مستقلة عن واجهة GitHub Pages. مفتاح OpenAI لا يوضع في المتصفح ولا في هذا المستودع.

## قبل التشغيل
1. أنشئ حساباً في Cloudflare وافتح Workers & Pages.
2. أنشئ Worker جديداً باسم `dabbirha-ai-api`.
3. انشر محتوى `worker.js` (أو اربط مجلد backend بمشروع Wrangler).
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
- حد الطلبات داخل ذاكرة Worker حد مبدئي best-effort، وليس بديلاً عن Cloudflare Rate Limiting عند الإطلاق العام.
- فعّل حدود الإنفاق والتنبيهات في مشروع OpenAI وراقب الاستخدام.
