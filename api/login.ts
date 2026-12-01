export const config = { runtime: "edge" };

import { json, passwordMatches, sameOrigin, sessionSetCookie, signSession } from "./_lib/session.js";

// Melodic admin login. Password: MELODIC_ADMIN_PASSWORD (server env only).
// Deliberately independent of the portfolio master code.
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ ok: false, error: "method-not-allowed" }, 405);
  if (!sameOrigin(req)) return json({ ok: false, error: "forbidden" }, 403);
  const expected = process.env.MELODIC_ADMIN_PASSWORD;
  const secret = process.env.MELODIC_SESSION_SECRET;
  if (!expected || !secret || secret.length < 32) {
    console.error("[login] MELODIC_ADMIN_PASSWORD or MELODIC_SESSION_SECRET (32+ chars) not configured");
    return json({ ok: false, error: "not-configured" }, 503);
  }
  let password: unknown;
  try { password = (await req.json())?.password; } catch { return json({ ok: false, error: "bad-request" }, 400); }
  if (typeof password !== "string" || password.length > 200) return json({ ok: false, error: "bad-request" }, 400);

  if (!(await passwordMatches(password, expected, secret))) {
    await new Promise(r => setTimeout(r, 600)); // slow down guessing
    return json({ ok: false, error: "wrong-password" }, 401);
  }
  return json({ ok: true }, 200, { "Set-Cookie": sessionSetCookie(await signSession(secret)) });
}
