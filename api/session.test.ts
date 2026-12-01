import { describe, it, expect, beforeEach, vi } from "vitest";
import { signSession, verifySession, passwordMatches, SESSION_TTL_SECONDS } from "./_lib/session";

const SECRET = "x".repeat(40);

describe("session cookie", () => {
  it("round-trips and rejects tampering / other secrets / expiry", async () => {
    const v = await signSession(SECRET);
    expect(await verifySession(v, SECRET)).toBe(true);
    expect(await verifySession(v.replace(/.$/, c => (c === "a" ? "b" : "a")), SECRET)).toBe(false);
    expect(await verifySession(v, "y".repeat(40))).toBe(false);
    expect(await verifySession(v, SECRET, Date.now() + (SESSION_TTL_SECONDS + 1) * 1000)).toBe(false);
    expect(await verifySession("garbage", SECRET)).toBe(false);
  });
  it("password compare", async () => {
    expect(await passwordMatches("hunter2", "hunter2", SECRET)).toBe(true);
    expect(await passwordMatches("hunter", "hunter2", SECRET)).toBe(false);
    expect(await passwordMatches("", "", SECRET)).toBe(false);
  });
});

describe("api handlers", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.MELODIC_ADMIN_PASSWORD = "correct horse";
    process.env.MELODIC_SESSION_SECRET = SECRET;
  });
  const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
    new Request(`https://melodic.test${url}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

  it("login: wrong password → 401, right → cookie", async () => {
    const { default: login } = await import("./login");
    expect((await login(post("/api/login", { password: "nope" }))).status).toBe(401);
    const ok = await login(post("/api/login", { password: "correct horse" }));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("set-cookie")).toMatch(/^mf_admin=.+HttpOnly; Secure; SameSite=Strict/);
  }, 10000);

  it("login: fails closed without config, rejects cross-origin", async () => {
    const { default: login } = await import("./login");
    expect((await login(post("/api/login", { password: "x" }, { origin: "https://evil.test" }))).status).toBe(403);
    delete process.env.MELODIC_SESSION_SECRET;
    expect((await login(post("/api/login", { password: "correct horse" }))).status).toBe(503);
  });

  it("admin: no cookie → 401; portfolio pl_owner cookie is NOT accepted", async () => {
    const { default: admin } = await import("./admin");
    expect((await admin(post("/api/admin", { action: "songs.pending" }))).status).toBe(401);
    expect((await admin(post("/api/admin", { action: "songs.pending" }, { cookie: "pl_owner=123.abc" }))).status).toBe(401);
  });

  it("admin: valid session; approve rejects 'unknown' raaga", async () => {
    const { default: admin } = await import("./admin");
    const cookie = `mf_admin=${encodeURIComponent(await signSession(SECRET))}`;
    expect((await admin(post("/api/admin", { action: "session" }, { cookie }))).status).toBe(200);
    process.env.VITE_GOV_SUPABASE_URL = "https://example.supabase.co";
    process.env.GOV_SUPABASE_SERVICE_ROLE_KEY = "k";
    const res = await admin(post("/api/admin", { action: "songs.approve", id: "00000000-0000-4000-8000-000000000000", raagaId: "unknown" }, { cookie }));
    expect(res.status).toBe(400);
  });
});
