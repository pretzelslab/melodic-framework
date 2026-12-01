// Melodic admin session: a stateless signed cookie, separate from the
// portfolio's pl_owner cookie. Value: "<expiresAtMs>.<hmacHex>", where
// hmacHex = HMAC-SHA256("melodic-admin:" + expiresAtMs, MELODIC_SESSION_SECRET).
// Files under api/_lib are not routes on Vercel.

export const SESSION_COOKIE = "mf_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 h

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function hmacHex(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}

// Edge runtime has no crypto.timingSafeEqual.
export function constantTimeEqual(a: string, b: string): boolean {
  const ab = new TextEncoder().encode(a), bb = new TextEncoder().encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

/** Compares secrets via their HMACs so lengths never leak. */
export async function passwordMatches(given: string, expected: string, secret: string): Promise<boolean> {
  if (!given || !expected) return false;
  const [a, b] = await Promise.all([hmacHex(`pw:${given}`, secret), hmacHex(`pw:${expected}`, secret)]);
  return constantTimeEqual(a, b);
}

export async function signSession(secret: string, now = Date.now()): Promise<string> {
  const exp = String(now + SESSION_TTL_SECONDS * 1000);
  return `${exp}.${await hmacHex(`melodic-admin:${exp}`, secret)}`;
}

export async function verifySession(value: string, secret: string, now = Date.now()): Promise<boolean> {
  const parts = value.split(".");
  if (parts.length !== 2 || !/^\d+$/.test(parts[0])) return false;
  if (Number(parts[0]) < now) return false;
  return constantTimeEqual(parts[1], await hmacHex(`melodic-admin:${parts[0]}`, secret));
}

function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq !== -1 && part.slice(0, eq).trim() === name) {
      try { return decodeURIComponent(part.slice(eq + 1).trim()); } catch { return undefined; }
    }
  }
  return undefined;
}

/** Fails closed: missing secret, cookie, or bad signature → false. */
export async function isAdminRequest(req: Request, secret: string | undefined): Promise<boolean> {
  if (!secret) return false;
  const value = readCookie(req.headers.get("cookie"), SESSION_COOKIE);
  return value ? verifySession(value, secret) : false;
}

export function sessionSetCookie(value: string): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function sessionClearCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

export function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
  });
}

/** Same-origin check for state-changing POSTs (defence in depth on top of SameSite=Strict). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; cookie is still required
  try { return new URL(origin).host === new URL(req.url).host; } catch { return false; }
}
