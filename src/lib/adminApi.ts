// Client for the Melodic admin API. Auth is the HttpOnly mf_admin cookie set
// by /api/login — separate from the portfolio's master code.

export type AdminAction =
  | { action: "session" }
  | { action: "songs.pending" }
  | { action: "songs.approve"; id: string; raagaId: string }
  | { action: "songs.reject"; id: string }
  | { action: "judgments.recent" };

export type AdminResult<T> =
  | { ok: true; data: T; error?: undefined }
  | { ok: false; data?: undefined; error: "login-required" | "failed" };

export async function adminCall<T = undefined>(body: AdminAction): Promise<AdminResult<T>> {
  try {
    const res = await fetch("/api/admin", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 401) return { ok: false, error: "login-required" };
    if (!res.ok) return { ok: false, error: "failed" };
    const json = await res.json();
    if (json?.ok !== true) return { ok: false, error: "failed" };
    return { ok: true, data: json.data as T };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function adminLogin(password: string): Promise<"ok" | "wrong" | "failed"> {
  try {
    const res = await fetch("/api/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.status === 401) return "wrong";
    return res.ok ? "ok" : "failed";
  } catch {
    return "failed";
  }
}

export async function adminLogout(): Promise<void> {
  try { await fetch("/api/logout", { method: "POST", credentials: "same-origin" }); } catch { /* ignore */ }
}
