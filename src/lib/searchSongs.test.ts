import { describe, it, expect } from "vitest";
import { searchSongs, matchVideoTitle, singerFromChannel, type IndexedSong } from "./titleLookup";

const idx: IndexedSong[] = [
  { title: "Lag Jaa Gale", movie: "Woh Kaun Thi?", raagaId: "pahadi", source: "curated", genre: "Film" },
  { title: "Lag Jaa Gale", movie: "Woh Kaun Thi?", singer: "Lata Mangeshkar", composer: "Madan Mohan", raagaId: "pahadi", source: "library" },
  { title: "Aage Bhi Jaane Na Tu", movie: "Waqt", raagaId: "pahadi", source: "curated" },
  { title: "Ae Meri Zohra Jabeen", movie: "Waqt", raagaId: "pilu", source: "curated" },
  { title: "Moh Moh Ke Dhaage", movie: "Dum Laga Ke Haisha", raagaId: "yaman", source: "curated" },
];

describe("searchSongs", () => {
  it("matches a typed prefix with spelling variants", () => {
    expect(searchSongs("lag ja", idx)[0].title).toBe("Lag Jaa Gale");
    expect(searchSongs("moh moh ke dhage", idx)[0].raagaId).toBe("yaman");
  });
  it("dedupes one song across sources, keeping the richest record", () => {
    const r = searchSongs("lag jaa gale", idx);
    expect(r.filter(s => s.title === "Lag Jaa Gale")).toHaveLength(1);
    expect(r[0].singer).toBe("Lata Mangeshkar");
  });
  it("lists a movie's songs when the movie is typed", () => {
    expect(searchSongs("waqt", idx).map(s => s.title).sort()).toEqual(["Aage Bhi Jaane Na Tu", "Ae Meri Zohra Jabeen"]);
  });
  it("returns nothing for 1 character or no match", () => {
    expect(searchSongs("l", idx)).toEqual([]);
    expect(searchSongs("xyzzy", idx)).toEqual([]);
  });
});

describe("matchVideoTitle / singerFromChannel", () => {
  it("finds the known song inside a noisy video title", () => {
    expect(matchVideoTitle("Lag Jaa Gale | Lata Mangeshkar | Woh Kaun Thi (1964) HD", idx)?.singer).toBe("Lata Mangeshkar");
    expect(matchVideoTitle("Random vlog", idx)).toBeNull();
  });
  it("takes singer only from '- Topic' channels", () => {
    expect(singerFromChannel("Lata Mangeshkar - Topic")).toBe("Lata Mangeshkar");
    expect(singerFromChannel("Saregama Music")).toBe("");
  });
});
