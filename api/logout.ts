export const config = { runtime: "edge" };

import { json, sessionClearCookie } from "./_lib/session.js";

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ ok: false, error: "method-not-allowed" }, 405);
  return json({ ok: true }, 200, { "Set-Cookie": sessionClearCookie() });
}
