// Phase 2 (listen and compare): 2–3 well-known songs per raaga to listen to
// beside its scale. Library songs come first (they have a YouTube video to
// embed); curated index rows follow as YouTube search links, which cost no
// API quota.

import type { Raaga } from "@/data/raagas";
import { normalizeTitle, type IndexedSong } from "./titleLookup";

export interface ReferenceSong {
  title: string;
  movie?: string;
  /** Present → embed inline. */
  youtubeId?: string;
  /** Always present: a YouTube search for the song. */
  searchUrl: string;
}

const searchUrl = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export function referenceSongs(
  raaga: Pick<Raaga, "id" | "songs">,
  index: IndexedSong[],
  opts: { exclude?: string; limit?: number } = {},
): ReferenceSong[] {
  const limit = opts.limit ?? 3;
  const seen = new Set<string>();
  if (opts.exclude) seen.add(normalizeTitle(opts.exclude));
  const out: ReferenceSong[] = [];
  const add = (r: ReferenceSong) => {
    const key = normalizeTitle(r.title);
    if (!key || seen.has(key) || out.length >= limit) return;
    seen.add(key);
    out.push(r);
  };

  // Library film songs first (familiar to novices), then classical.
  const lib = [...raaga.songs].sort((a, b) => (a.genre === b.genre ? 0 : a.genre === "Film" ? -1 : 1));
  for (const s of lib) {
    add({ title: s.title, movie: s.movie, youtubeId: s.youtubeId, searchUrl: searchUrl(s.youtubeQuery || s.title) });
  }
  for (const s of index) {
    if (s.raagaId !== raaga.id || s.source === "library") continue;
    add({ title: s.title, movie: s.movie, searchUrl: searchUrl([s.title, s.movie].filter(Boolean).join(" ")) });
  }
  return out;
}
