// Phase 2 (listen and compare), step 1: narrow 28 raagas to a short list
// from two optional questions a novice can answer: when does the song feel
// like it belongs, and what's its feel. Never returns an empty list.

import type { Raaga } from "@/data/raagas";

export type TimeBucket = "dawn" | "morning" | "afternoon" | "evening" | "night" | "late-night";
export type MoodTag = "romantic" | "devotional" | "sad" | "serious" | "happy";

export const TIME_BUCKETS: { id: TimeBucket; label: string }[] = [
  { id: "dawn", label: "Dawn" },
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
  { id: "night", label: "Night" },
  { id: "late-night", label: "Late night" },
];

export const MOOD_TAGS: { id: MoodTag; label: string }[] = [
  { id: "romantic", label: "Romantic" },
  { id: "devotional", label: "Devotional / peaceful" },
  { id: "sad", label: "Sad / longing" },
  { id: "serious", label: "Serious / intense" },
  { id: "happy", label: "Happy / light" },
];

const TIME_MAP: Record<string, TimeBucket | "any"> = {
  "pre-dawn": "dawn",
  dawn: "dawn",
  morning: "morning",
  "late morning": "morning",
  afternoon: "afternoon",
  "late afternoon": "afternoon",
  dusk: "evening",
  evening: "evening",
  night: "night",
  "late night": "late-night",
  "any time": "any",
};

const MOOD_WORDS: Record<MoodTag, string[]> = {
  romantic: ["romantic"],
  devotional: ["devotional", "serene", "peaceful", "meditative", "profound"],
  sad: ["melancholic", "longing", "nostalgic"],
  serious: ["serious", "grave", "majestic", "intense", "anxious", "austere", "deep", "contemplative"],
  happy: ["joyful", "playful", "light"],
};

export function timeBucket(time?: string): TimeBucket | "any" | null {
  if (!time) return null;
  return TIME_MAP[time.trim().toLowerCase()] ?? null;
}

export function moodTags(mood?: string): Set<MoodTag> {
  const words = (mood || "").toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const out = new Set<MoodTag>();
  for (const [tag, list] of Object.entries(MOOD_WORDS) as [MoodTag, string[]][]) {
    if (list.some(w => words.includes(w))) out.add(tag);
  }
  return out;
}

export interface ShortlistFilters {
  time?: TimeBucket | null;
  moods?: MoodTag[];
}

export interface ShortlistResult<R> {
  raagas: R[];
  /** True when filters were set but nothing matched, so all raagas came back. */
  fellBack: boolean;
}

/**
 * Score: +2 for a time match ("Any time" raagas match every time), +1 per
 * mood tag matched. With filters set, keep only score > 0, best first
 * (ties keep library order). No filters → every raaga in library order.
 */
export function shortlistRaagas<R extends Pick<Raaga, "id" | "time" | "mood">>(
  raagas: R[],
  filters: ShortlistFilters = {},
  limit = 6,
): ShortlistResult<R> {
  const moods = filters.moods ?? [];
  const hasFilters = !!filters.time || moods.length > 0;
  if (!hasFilters) return { raagas: [...raagas], fellBack: false };

  const scored = raagas.map((r, i) => {
    let score = 0;
    const tb = timeBucket(r.time);
    if (filters.time && (tb === filters.time || tb === "any")) score += 2;
    const tags = moodTags(r.mood);
    for (const m of moods) if (tags.has(m)) score += 1;
    return { r, i, score };
  });
  const hits = scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score || a.i - b.i);
  if (!hits.length) return { raagas: [...raagas], fellBack: true };
  return { raagas: hits.slice(0, limit).map(s => s.r), fellBack: false };
}
