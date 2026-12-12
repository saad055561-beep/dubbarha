const recentCalls = new Map();

export default async (request) => {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "METHOD_NOT_ALLOWED" }), {
      status: 405, headers: { "content-type": "application/json; charset=utf-8", "allow": "POST" }
    });
  }

  const ip = request.headers.get("x-nf-client-connection-ip") || "unknown";
  const now = Date.now();
  const recent = (recentCalls.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 8) return new Response(JSON.stringify({ error: "RATE_LIMITED", message: "وصلت للحد المؤقت من الطلبات. حاول بعد دقيقة." }), { status: 429, headers: { "content-type": "application/json; charset=utf-8", "retry-after": "60" } });
  recent.push(now);
  recentCalls.set(ip, recent);

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "AI_NOT_CONFIGURED", message: "خدمة الذكاء الاصطناعي لم تُفعّل بعد." }), {
      status: 503, headers: { "content-type": "application/json; charset=utf-8" }
    });
  }

  let body;
  try { body = await request.json(); }
  catch {
    return new Response(JSON.stringify({ error: "INVALID_JSON" }), {
      status: 400, headers: { "content-type": "application/json; charset=utf-8" }
    });
  }

  const query = typeof body.query === "string" ? body.query.trim().slice(0, 700) : "";
  if (!query) {
    return new Response(JSON.stringify({ error: "QUERY_REQUIRED" }), {
      status: 400, headers: { "content-type": "application/json; charset=utf-8" }
    });
  }

  const history = Array.isArray(body.history) ? body.history.slice(-6).filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").map(m => ({ role: m.role, content: m.content.slice(0, 700) })) : [];

  const products = Array.isArray(body.products) ? body.products.slice(0, 18).map((p) => ({
    name: String(p.name || "").slice(0, 120),
    category: String(p.category || "").slice(0, 40),
    price: Number.isFinite(Number(p.price)) ? Number(p.price) : null,
    rating: Number.isFinite(Number(p.rating)) ? Number(p.rating) : null,
    tags: String(p.tags || "").slice(0, 180),
    useCases: String(p.useCases || "").slice(0, 180)
  })) : [];

  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "authorization": `Bearer ${apiKey}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-6-luna",
        store: false,
        max_output_tokens: 420,
        instructions: [
          "أنت مساعد التسوق الذكي في دبّرها، تتحدث بالعربية السعودية الواضحة والمختصرة.",
          "افهم مقصد العميل حتى مع اللهجة والأخطاء الإملائية، واطلب سؤالاً واحداً فقط إذا كانت معلومة أساسية ناقصة.",
          "استخدم كتالوج المنتجات المرفق فقط عند ذكر منتج أو سعر أو تقييم. لا تخترع مواصفات أو أسعاراً أو مخزوناً أو روابط.",
          "إذا لم توجد منتجات مناسبة في الكتالوج، قل ذلك بوضوح واقترح تعديل الطلب أو الميزانية.",
          "اذكر أن الأسعار استرشادية ما لم يذكر مصدر تحقق حديث في بيانات المنتج.",
          "لا تنفذ شراءً أو دفعاً، ولا تطلب بيانات شخصية أو بنكية."
        ].join("\n"),
        input: [...history, { role: "user", content: "طلب العميل الحالي:\\n" + query + "\\n\\nكتالوج المنتجات المتاح (بيانات مرجعية فقط):\\n" + JSON.stringify(products) }]
      })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return new Response(JSON.stringify({ error: "AI_PROVIDER_ERROR", message: "تعذر إكمال تحليل الطلب حالياً." }), {
        status: upstream.status === 429 ? 429 : 502,
        headers: { "content-type": "application/json; charset=utf-8" }
      });
    }

    const reply = typeof data.output_text === "string" ? data.output_text.trim() :
      (data.output || []).flatMap(item => item.content || [])
        .filter(item => item.type === "output_text" && item.text)
        .map(item => item.text).join("\n").trim();

    if (!reply) {
      return new Response(JSON.stringify({ error: "EMPTY_AI_RESPONSE" }), {
        status: 502, headers: { "content-type": "application/json; charset=utf-8" }
      });
    }

    return new Response(JSON.stringify({ reply, model: data.model || process.env.OPENAI_MODEL || "gpt-6-luna" }), {
      status: 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  } catch {
    return new Response(JSON.stringify({ error: "AI_UNAVAILABLE", message: "خدمة الذكاء غير متاحة مؤقتاً." }), {
      status: 502, headers: { "content-type": "application/json; charset=utf-8" }
    });
  }
};
