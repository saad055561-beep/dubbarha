const MODEL = "gpt-6-luna";
const MAX_BODY = 30000;
const MAX_QUERY = 500;
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 12;
const hits = new Map();

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGIN || "https://saad055561-beep.github.io").split(",").map(x => x.trim());
  const ok = allowed.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}
function limited(key) {
  const now = Date.now();
  const item = hits.get(key);
  if (!item || now - item.start > WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
    return false;
  }
  item.count += 1;
  return item.count > LIMIT;
}
function responseText(data) {
  if (typeof data.output_text === "string") return data.output_text;
  const parts = [];
  for (const item of data.output || []) {
    for (const part of item.content || []) if (part.type === "output_text" && part.text) parts.push(part.text);
  }
  return parts.join("\n");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (origin && headers["Access-Control-Allow-Origin"] === "null") return json({ error: "Origin not allowed" }, 403, headers);
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/health") return json({ ok: true, service: "dabbirha-ai" }, 200, headers);
    if (request.method !== "POST" || url.pathname !== "/api/recommend") return json({ error: "Not found" }, 404, headers);
    if (!env.OPENAI_API_KEY) return json({ error: "AI service is not configured" }, 503, headers);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (limited(ip)) return json({ error: "Too many requests. Please wait a few minutes." }, 429, headers);
    let rawBody;
    try { rawBody = await request.text(); } catch { return json({ error: "Invalid request body" }, 400, headers); }
    if (rawBody.length > MAX_BODY) return json({ error: "Request too large" }, 413, headers);
    let body;
    try { body = JSON.parse(rawBody); } catch { return json({ error: "Invalid JSON" }, 400, headers); }
    const query = String(body.query || "").trim().slice(0, MAX_QUERY);
    if (!query) return json({ error: "اكتب طلبك أولاً." }, 400, headers);
    const products = Array.isArray(body.products) ? body.products.slice(0, 30) : [];
    const safeProducts = products.map((p, i) => ({
      id: i,
      name: String(p.name || "").slice(0, 120),
      category: String(p.category || "").slice(0, 40),
      price: Number(p.price) || 0,
      rating: Number(p.rating) || 0,
      tags: String(p.tags || "").slice(0, 180),
      useCases: String(p.useCases || "").slice(0, 180),
      priceSource: String(p.priceSource || "").slice(0, 40),
      priceCheckedAt: String(p.priceCheckedAt || "").slice(0, 24)
    })).filter(p => p.name);
    if (!safeProducts.length) return json({ error: "لا توجد منتجات في الكتالوج لهذه الفئة." }, 422, headers);

    const instructions = [
      "أنت المساعد الذكي لمتجر دبّرها في السعودية. أجب بالعربية الواضحة وباختصار.",
      "حلل نية المستخدم وميزانيته واستخدامه، ثم اختر حتى 3 منتجات من القائمة المرفقة فقط.",
      "ممنوع اختراع منتج أو سعر أو تقييم أو توفر أو رابط. لا تعتبر السعر حياً؛ اذكر أنه استرشادي إذا لم يوجد تاريخ تحقق.",
      "إذا كانت معلومات المستخدم غير كافية لاتخاذ قرار، اطرح سؤال توضيح واحداً في message واجعل selected_ids مصفوفة فارغة.",
      "أعد JSON فقط بالشكل: {\"message\":\"شرح مختصر\",\"selected_ids\":[0,1,2]}. selected_ids يجب أن تكون أرقام id من القائمة فقط."
    ].join("\n");
    const payload = {
      model: env.OPENAI_MODEL || MODEL,
      store: false,
      max_output_tokens: 500,
      input: [
        { role: "system", content: [{ type: "input_text", text: instructions }] },
        { role: "user", content: [{ type: "input_text", text: "طلب المستخدم: " + query + "\n\nالمنتجات المتاحة (JSON):\n" + JSON.stringify(safeProducts) }] }
      ]
    };
    let upstream;
    try {
      upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch {
      return json({ error: "تعذر الاتصال بخدمة الذكاء الاصطناعي. حاول لاحقاً." }, 502, headers);
    }
    if (!upstream.ok) {
      const err = await upstream.text();
      console.error("OpenAI request failed", upstream.status, err.slice(0, 500));
      return json({ error: upstream.status === 429 ? "الخدمة مشغولة حالياً، حاول بعد قليل." : "تعذر إكمال التحليل الذكي حالياً." }, upstream.status === 429 ? 429 : 502, headers);
    }
    const result = await upstream.json();
    let parsed;
    try {
      const raw = responseText(result).replace(/^\s*```json\s*/i, "").replace(/\s*```\s*$/, "");
      parsed = JSON.parse(raw);
    } catch {
      return json({ error: "وصل رد غير متوقع من خدمة الذكاء الاصطناعي." }, 502, headers);
    }
    const ids = Array.isArray(parsed.selected_ids) ? parsed.selected_ids : [];
    const picks = [...new Set(ids)].filter(id => Number.isInteger(id) && id >= 0 && id < safeProducts.length).slice(0, 3).map(id => safeProducts[id]);
    return json({
      message: String(parsed.message || "حللت طلبك ورتبت الخيارات المتاحة.").slice(0, 900),
      picks,
      model: env.OPENAI_MODEL || MODEL,
      price_notice: "الأسعار المعروضة من الكتالوج استرشادية وليست تحققاً مباشراً من المتجر."
    }, 200, headers);
  }
};
