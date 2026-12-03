// Phase 3 admin: aggregate stored judgments into per-song community votes.
// Judgments have no foreign key to song requests (anon inserts happen before
// the request row exists), so they are matched by normalised title, plus
// movie when both sides have one. Votes inform the admin; they never approve
// a song (trust model: community evidence caps at 0.7 and can't approve alone).

export interface JudgmentRecord {
  song_title: string;
  movie: string | null;
  identify_method: "listen_compare" | "title_lookup" | "sargam";
  chosen_raaga_id: string | null;
  submitted_raaga_id: string;
  created_at: string;
}

export interface VoteCount {
  raagaId: string | null; // null = "Not sure"
  total: number;
  byMethod: Partial<Record<JudgmentRecord["identify_method"], number>>;
}

export interface SongVotes {
  total: number;
  counts: VoteCount[]; // most votes first; "Not sure" last
  /** Leading raaga if it has a strict plurality of decided votes. */
  leader: string | null;
  recent: JudgmentRecord[]; // newest 5
}

export const normTitle = (s: string | null | undefined) =>
  (s ?? "").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function votesFor(song: { title: string; movie?: string | null }, judgments: JudgmentRecord[]): SongVotes {
  const t = normTitle(song.title);
  const m = normTitle(song.movie);
  const mine = judgments.filter(j => {
    if (normTitle(j.song_title) !== t) return false;
    const jm = normTitle(j.movie);
    return !m || !jm || jm === m;
  });

  const map = new Map<string | null, VoteCount>();
  for (const j of mine) {
    const v = map.get(j.chosen_raaga_id) ?? { raagaId: j.chosen_raaga_id, total: 0, byMethod: {} };
    v.total++;
    v.byMethod[j.identify_method] = (v.byMethod[j.identify_method] ?? 0) + 1;
    map.set(j.chosen_raaga_id, v);
  }
  const counts = [...map.values()].sort(
    (a, b) => Number(a.raagaId === null) - Number(b.raagaId === null) || b.total - a.total || String(a.raagaId).localeCompare(String(b.raagaId)),
  );
  const decided = counts.filter(c => c.raagaId !== null);
  const leader = decided.length && (decided.length === 1 || decided[0].total > decided[1].total) ? decided[0].raagaId : null;
  const recent = [...mine].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
  return { total: mine.length, counts, leader, recent };
}
