// Phase 1: "Related songs" strip, built from our own raaga graph (YouTube's
// related-videos API parameter was retired). Ranking, per the spec:
//   1. same raaga  2. sibling raagas ("similar scale, different feel")
//   3. same time of day  4. same singer or composer
import type { RaagaWithGrammar, Song } from "@/data/raagas";

export type RelatedReason = "same-raaga" | "sibling" | "same-time" | "same-artist";

export interface RelatedSong {
  song: Song;
  raagaId: string;
  raagaName: string;
  reason: RelatedReason;
  label: string;
}

const RANK: Record<RelatedReason, number> = { "same-raaga": 0, sibling: 1, "same-time": 2, "same-artist": 3 };

function norm(s?: string) {
  return (s || "").toLowerCase().trim();
}

export function getRelatedSongs(
  song: Song,
  raagaId: string,
  raagas: RaagaWithGrammar[],
  extraSongs: Record<string, Song[]> = {},
  limit = 6,
): RelatedSong[] {
  const byId = new Map(raagas.map(r => [r.id, r]));
  const current = byId.get(raagaId);
  if (!current) return [];
  const siblings = new Set(current.grammar?.siblings ?? []);
  const artists = new Set([norm(song.singer), norm(song.composer)].filter(Boolean));
  const seen = new Set<string>([norm(song.title)]);
  const out: RelatedSong[] = [];

  for (const r of raagas) {
    for (const s of [...r.songs, ...(extraSongs[r.id] || [])]) {
      const key = norm(s.title);
      if (s.id === song.id || seen.has(key)) continue;
      let reason: RelatedReason | null = null;
      if (r.id === raagaId) reason = "same-raaga";
      else if (siblings.has(r.id) || r.grammar?.siblings.includes(raagaId)) reason = "sibling";
      else if (current.time && r.time === current.time && current.time !== "Any time") reason = "same-time";
      else if (artists.has(norm(s.singer)) || artists.has(norm(s.composer))) reason = "same-artist";
      if (!reason) continue;
      seen.add(key);
      out.push({ song: s, raagaId: r.id, raagaName: r.name, reason, label: labelFor(reason, r, current, s, song) });
    }
  }
  return out.sort((a, b) => RANK[a.reason] - RANK[b.reason]).slice(0, limit);
}

function labelFor(reason: RelatedReason, r: RaagaWithGrammar, current: RaagaWithGrammar, s: Song, from: Song): string {
  switch (reason) {
    case "same-raaga": return `Also in ${r.name}`;
    case "sibling": return `${r.name} · similar scale, different feel`;
    case "same-time": {
      const t = (current.time || "").toLowerCase();
      return `${r.name} · also ${/^[aeiou]/.test(t) ? "an" : "a"} ${t} raaga`;
    }
    case "same-artist": {
      const who = norm(s.singer) === norm(from.singer) || norm(s.singer) === norm(from.composer) ? s.singer : s.composer;
      return `${r.name} · also ${who}`;
    }
  }
}
