import { describe, expect, it } from "vitest";
import { votesFor, type JudgmentRecord } from "./judgmentVotes";

const j = (over: Partial<JudgmentRecord>): JudgmentRecord => ({
  song_title: "Lag Jaa Gale", movie: "Woh Kaun Thi?", identify_method: "listen_compare",
  chosen_raaga_id: "pahadi", submitted_raaga_id: "unknown", created_at: "2026-12-01T00:00:00Z", ...over,
});

describe("votesFor", () => {
  it("matches by normalised title and movie, counts by method", () => {
    const v = votesFor({ title: "lag jaa gale!", movie: "Woh Kaun Thi" }, [
      j({}), j({ identify_method: "sargam" }), j({ chosen_raaga_id: "bhupali" }), j({ chosen_raaga_id: null }),
      j({ movie: "Other Film" }), j({ song_title: "Different" }),
    ]);
    expect(v.total).toBe(4);
    expect(v.leader).toBe("pahadi");
    expect(v.counts[0]).toEqual({ raagaId: "pahadi", total: 2, byMethod: { listen_compare: 1, sargam: 1 } });
    expect(v.counts.at(-1)!.raagaId).toBeNull();
  });

  it("no leader on a tie; judgments without a movie still match", () => {
    const v = votesFor({ title: "Lag Jaa Gale", movie: "Woh Kaun Thi?" }, [j({ movie: null }), j({ chosen_raaga_id: "bhupali" })]);
    expect(v.total).toBe(2);
    expect(v.leader).toBeNull();
  });

  it("keeps the newest 5", () => {
    const many = Array.from({ length: 8 }, (_, i) => j({ created_at: `2026-12-0${i + 1}T00:00:00Z` }));
    const v = votesFor({ title: "Lag Jaa Gale" }, many);
    expect(v.recent).toHaveLength(5);
    expect(v.recent[0].created_at).toBe("2026-12-08T00:00:00Z");
  });
});
