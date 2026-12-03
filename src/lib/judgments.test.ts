import { toJudgmentRow } from "./judgments";

describe("toJudgmentRow", () => {
  const base = { raagaId: "yaman", shortlist: ["yaman", "bhupali"], filters: { time: null, moods: [] }, played: ["yaman"], saHz: 138.59 };

  it("maps a pick and keeps the submitted raaga separately (captures overrides)", () => {
    const row = toJudgmentRow(base, { title: "  Song  ", movie: "", submittedRaagaId: "bhupali" });
    expect(row).toEqual({
      song_title: "Song", movie: null, identify_method: "listen_compare",
      chosen_raaga_id: "yaman", submitted_raaga_id: "bhupali",
      shortlist: ["yaman", "bhupali"], filters: { time: null, moods: [] }, played: ["yaman"], sa_hz: 138.59,
    });
  });

  it("stays inside the table's size limits", () => {
    const row = toJudgmentRow({ ...base, raagaId: null, shortlist: Array(60).fill("x") }, { title: "t".repeat(300), submittedRaagaId: "unknown" });
    expect(row.song_title).toHaveLength(200);
    expect(row.shortlist).toHaveLength(40);
    expect(row.chosen_raaga_id).toBeNull();
  });
});
