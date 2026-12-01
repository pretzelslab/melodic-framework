export const config = { runtime: "edge" };

import { getAdminDb } from "./_lib/adminDb.js";
import { isAdminRequest, json, sameOrigin } from "./_lib/session.js";

// Melodic admin: moderate melodic_song_requests (existing table, shared
// Supabase project). Gate: mf_admin cookie from /api/login.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RAAGA_ID_RE = /^[a-z0-9-]{1,64}$/i;
const UNKNOWN_RAAGA_ID = "unknown";

type AdminBody =
  | { action: "session" }
  | { action: "songs.pending" }
  | { action: "songs.approve"; id: string; raagaId: string }
  | { action: "songs.reject"; id: string };

const badRequest = () => json({ ok: false, error: "bad-request" }, 400);
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

function dbError(action: string, message: string): Response {
  console.error(`[admin ${action} failed]`, message);
  return json({ ok: false, error: "db-error" }, 502);
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ ok: false, error: "method-not-allowed" }, 405);
  if (!sameOrigin(req)) return json({ ok: false, error: "forbidden" }, 403);
  if (!(await isAdminRequest(req, process.env.MELODIC_SESSION_SECRET))) {
    return json({ ok: false, error: "login-required" }, 401);
  }

  let body: AdminBody;
  try { body = await req.json(); } catch { return badRequest(); }
  if (!body || typeof body !== "object" || typeof (body as { action?: unknown }).action !== "string") return badRequest();

  if (body.action === "session") return json({ ok: true });

  const db = getAdminDb();
  if (!db) {
    console.error("[admin] GOV_SUPABASE_SERVICE_ROLE_KEY or VITE_GOV_SUPABASE_URL not configured");
    return json({ ok: false, error: "not-configured" }, 503);
  }

  switch (body.action) {
    case "songs.pending": {
      const { data, error } = await db
        .from("melodic_song_requests")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) return dbError(body.action, error.message);
      return json({ ok: true, data: data ?? [] });
    }
    case "songs.approve": {
      if (!isUuid(body.id) || typeof body.raagaId !== "string" || !RAAGA_ID_RE.test(body.raagaId) || body.raagaId === UNKNOWN_RAAGA_ID) {
        return badRequest();
      }
      const { error } = await db
        .from("melodic_song_requests")
        .update({ status: "approved", raaga_id: body.raagaId })
        .eq("id", body.id);
      if (error) return dbError(body.action, error.message);
      return json({ ok: true });
    }
    case "songs.reject": {
      if (!isUuid(body.id)) return badRequest();
      const { error } = await db.from("melodic_song_requests").update({ status: "rejected" }).eq("id", body.id);
      if (error) return dbError(body.action, error.message);
      return json({ ok: true });
    }
    default:
      return badRequest();
  }
}
