// Phase 1, layer 1 ("Option C"): song title → raaga lookup.
// Matches what a visitor types against a song→raaga index built from the
// built-in library plus admin-approved songs. Fuzzy on purpose: Hindi song
// titles are romanised many ways ("Piya Bin" / "Piyaa Bin", "Jhanak" /
// "Jhanaq"), so both sides are normalised before scoring.

export interface IndexedSong {
  title: string;
  movie?: string;
  singer?: string;
  raagaId: string;
  /** Where the song→raaga pairing came from. */
  source: "library" | "approved" | "curated";
  /** Public source for curated rows. */
  sourceUrl?: string;
}

export interface RaagaSuggestion {
  raagaId: string;
  /** 0–1. */
  confidence: number;
  source: IndexedSong["source"] | "ai";
  matchedTitle: string;
  /** AI suggestions are always unverified until an admin approves. */
  verified: boolean;
  reason?: string;
  sourceUrl?: string;
}

/** Lowercase, strip accents/punctuation, collapse common romanisation variants. */
export function normalizeTitle(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")          // "(From 'Movie')", "[Official Video]"
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/aa+/g, "a")
    .replace(/ee+/g, "i")
    .replace(/oo+/g, "u")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/q/g, "k")
    .replace(/(.)\1+/g, "$1")                   // "jhanakk" → "jhanak"
    .replace(/h\b/g, "")                         // trailing aspirate: "ho" vs "hoh"
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set(["a", "the", "ki", "ka", "ke", "se", "me", "mein", "hai", "ho", "na", "re", "song", "full", "video", "lyrics", "official", "hd", "audio", "remastered"]);

function tokens(s: string): string[] {
  return normalizeTitle(s).split(" ").filter(t => t && !STOP.has(t));
}

/** Score 0–1 between a typed query and an indexed title. */
export function titleScore(query: string, title: string): number {
  const q = normalizeTitle(query);
  const t = normalizeTitle(title);
  if (!q || !t) return 0;
  if (q === t) return 1;
  if (t.includes(q) && q.length >= 6) return 0.85 + 0.1 * (q.length / t.length);
  if (q.includes(t) && t.length >= 6) return 0.85;   // e.g. YouTube title containing the song title
  const qa = tokens(query), ta = tokens(title);
  if (!qa.length || !ta.length) return 0;
  const tset = new Set(ta);
  const hits = qa.filter(x => tset.has(x)).length;
  // Coverage of the indexed title matters most: typing 3 of 4 title words is a strong hint.
  const coverage = hits / ta.length;
  const precision = hits / qa.length;
  return Math.min(0.84, 0.7 * coverage + 0.3 * precision);
}

export const MIN_CONFIDENCE = 0.5;

/** Top raaga suggestions for a typed title, best first, one per raaga. */
export function lookupRaagaByTitle(query: string, index: IndexedSong[], limit = 3): RaagaSuggestion[] {
  if (normalizeTitle(query).length < 3) return [];
  const best = new Map<string, RaagaSuggestion>();
  for (const s of index) {
    let score = titleScore(query, s.title);
    if (s.movie) score = Math.max(score, 0.9 * titleScore(query, `${s.title} ${s.movie}`));
    if (score < MIN_CONFIDENCE) continue;
    const prev = best.get(s.raagaId);
    if (!prev || score > prev.confidence) {
      best.set(s.raagaId, {
        raagaId: s.raagaId,
        confidence: Math.round(score * 100) / 100,
        source: s.source,
        matchedTitle: s.title,
        verified: true,
        sourceUrl: s.sourceUrl,
      });
    }
  }
  return [...best.values()].sort((a, b) => b.confidence - a.confidence).slice(0, limit);
}

/** Optional server fallback (api/lookup-raaga). Returns null when not configured or on any error. */
export async function aiLookupRaaga(title: string, movie: string | undefined, raagaIds: string[]): Promise<RaagaSuggestion | null> {
  try {
    const res = await fetch("/api/lookup-raaga", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, movie }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.ok || !raagaIds.includes(json.raagaId)) return null;
    return {
      raagaId: json.raagaId,
      confidence: Math.max(0, Math.min(0.6, Number(json.confidence) || 0)), // capped: never outranks a verified match
      source: "ai",
      matchedTitle: title,
      verified: false,
      reason: typeof json.reason === "string" ? json.reason.slice(0, 300) : undefined,
    };
  } catch {
    return null;
  }
}
