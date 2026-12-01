export const config = { runtime: "edge" };

import { json, sameOrigin } from "./_lib/session.js";

// Optional AI fallback for title→raaga lookup (spec layer 1). Off unless
// ANTHROPIC_API_KEY is set. Result is always shown as "unverified"; the
// client also rejects any raaga id outside its own list.

const RAAGA_IDS = [
  "lalit", "bhairav", "ahir-bhairav", "jogiya", "bhairavi", "todi", "asavari", "bhimpalasi", "multani",
  "madhuvanti", "bageshri", "puriya", "marwa", "yaman", "bhupali", "kedar", "pahadi", "khamaj", "desh",
  "kafi", "tilang", "bihag", "durga", "malkauns", "darbari", "jaunpuri", "miyan-malhar", "pilu",
];

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ ok: false, error: "method-not-allowed" }, 405);
  if (!sameOrigin(req)) return json({ ok: false, error: "forbidden" }, 403);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ ok: false, error: "not-configured" }, 503);

  let title: unknown, movie: unknown;
  try { ({ title, movie } = await req.json()); } catch { return json({ ok: false, error: "bad-request" }, 400); }
  if (typeof title !== "string" || !title.trim() || title.length > 150) return json({ ok: false, error: "bad-request" }, 400);
  if (movie !== undefined && (typeof movie !== "string" || movie.length > 150)) return json({ ok: false, error: "bad-request" }, 400);

  const prompt =
    `Which Hindustani raaga is the Indian song below primarily based on? Choose ONLY from these ids: ${RAAGA_IDS.join(", ")}. ` +
    `If you are not reasonably sure, or it is not in the list, answer "none".\n` +
    `Song title: ${JSON.stringify(title.trim())}\n` + (movie ? `Movie: ${JSON.stringify(String(movie).trim())}\n` : "") +
    `Reply with JSON only: {"raagaId": "<id or none>", "confidence": <0-1>, "reason": "<one short sentence>"}`;

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.MELODIC_LOOKUP_MODEL || "claude-haiku-5-5",
        max_tokens: 200,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) return json({ ok: false, error: "upstream" }, 502);
    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? "";
    const m = text.match(/\{[\s\S]*\}/);
    const parsed = m ? JSON.parse(m[0]) : null;
    if (!parsed || !RAAGA_IDS.includes(parsed.raagaId)) return json({ ok: false, error: "no-match" }, 200);
    return json({
      ok: true,
      raagaId: parsed.raagaId,
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
      reason: typeof parsed.reason === "string" ? parsed.reason.slice(0, 300) : undefined,
      verified: false,
    });
  } catch {
    return json({ ok: false, error: "upstream" }, 502);
  }
}
