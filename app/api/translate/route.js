// Traduz nomes (e, se pedido, o passo a passo) de exercícios do banco em inglês.
import { createClient } from "@supabase/supabase-js";
import { requireOwner, consumeQuota, readJson, RequestError, requestFailure } from "@/lib/ai-guard.mjs";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req) {
  try {
    const uid = await requireOwner(req, { createClient });
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) return Response.json({ error: "nokey" }, { status: 501 });
    const { items } = await readJson(req, 60000);
    if (!Array.isArray(items) || !items.length || items.length > 120
      || items.some((i) => !i || typeof i.id !== "string" || typeof i.en !== "string" || i.id.length > 120 || i.en.length > 120 || (i.s != null && (!Array.isArray(i.s) || i.s.length > 15 || i.s.some((t) => typeof t !== "string" || t.length > 600)))))
      throw new RequestError(400, "input");
    await consumeQuota(uid, { createClient });
    const prompt = `Traduza para português do Brasil, com o nome usado em academias brasileiras (ex.: "Incline Dumbbell Press" → "Supino inclinado com halteres", "Lat Pulldown" → "Puxada frontal", "Preacher Curl" → "Rosca Scott").
Para itens com "s", traduza também o passo a passo em frases curtas e diretas (máx. 5 passos) e acrescente "erro": o erro mais comum, em uma frase.
Responda APENAS JSON: {"items":[{"id":"...","n":"...","s":["..."],"erro":"..."}]} (s e erro só quando pedidos).
Itens: ${JSON.stringify(items)}`;
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: AbortSignal.timeout(55000),
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.TRANSLATE_MODEL || process.env.COACH_MODEL || "claude-sonnet-5-5", max_tokens: 12000, messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) return Response.json({ error: "api" }, { status: 502 });
    const j = await r.json();
    const txt = (j.content || []).filter((c) => c.type === "text").map((c) => c.text || "").join("");
    const out = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
    const ok = (out.items || []).filter((i) => i && typeof i.id === "string" && typeof i.n === "string").map((i) => ({ id: i.id, n: i.n.slice(0, 120), ...(Array.isArray(i.s) ? { s: i.s.slice(0, 8).map((t) => String(t).slice(0, 300)) } : {}), ...(i.erro ? { erro: String(i.erro).slice(0, 200) } : {}) }));
    return Response.json({ items: ok, usage: j.usage });
  } catch (e) { return requestFailure(e); }
}
