import { describe, it, expect } from "vitest";
import { DEMO_RAAGAS } from "@/data/raagas";
import { RAAGA_GRAMMAR } from "@/data/grammar";
import { getRelatedSongs } from "./relatedSongs";

const byId = (id: string) => DEMO_RAAGAS.find(r => r.id === id)!;

describe("raaga grammar data", () => {
  it("covers all raagas, with valid swaras and sibling ids", () => {
    const ids = new Set(DEMO_RAAGAS.map(r => r.id));
    expect(DEMO_RAAGAS).toHaveLength(28);
    const swara = /^\.?[SrRgGmMPdDnN]'?$/;
    for (const r of DEMO_RAAGAS) {
      const g = RAAGA_GRAMMAR[r.id];
      expect(g, r.id).toBeTruthy();
      for (const n of [...g.aarohan, ...g.avarohan, g.vadi, g.samvadi, ...g.varjit]) expect(n, `${r.id}:${n}`).toMatch(swara);
      for (const sib of g.siblings) expect(ids.has(sib), `${r.id} → ${sib}`).toBe(true);
      // a varjit note must not appear in aarohan/avarohan
      for (const v of g.varjit) {
        const used = [...g.aarohan, ...g.avarohan].map(x => x.replace(/[.']/g, ""));
        expect(used, `${r.id} varjit ${v}`).not.toContain(v);
      }
    }
  });
});

describe("getRelatedSongs", () => {
  it("ranks same raaga first, then siblings labelled 'similar scale'", () => {
    const yaman = byId("yaman");
    const extra = { yaman: [{ id: "x1", title: "Another Yaman Song", singer: "A", composer: "B", genre: "Film" as const, youtubeQuery: "q" }] };
    const rel = getRelatedSongs(yaman.songs[0], "yaman", DEMO_RAAGAS, extra);
    expect(rel[0]).toMatchObject({ reason: "same-raaga", raagaId: "yaman" });
    const sib = rel.find(r => r.reason === "sibling");
    expect(sib?.label).toMatch(/similar scale, different feel/);
    expect(rel.some(r => r.song.id === yaman.songs[0].id)).toBe(false);
  });
  it("returns at least 3 items for every raaga with 2+ songs (acceptance criterion)", () => {
    for (const r of DEMO_RAAGAS) {
      if (r.songs.length < 2) continue;
      expect(getRelatedSongs(r.songs[0], r.id, DEMO_RAAGAS).length, r.id).toBeGreaterThanOrEqual(3);
    }
  });
  it("unknown raaga → empty", () => {
    expect(getRelatedSongs(byId("yaman").songs[0], "nope", DEMO_RAAGAS)).toEqual([]);
  });
});
