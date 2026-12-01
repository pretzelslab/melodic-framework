import { describe, it, expect } from "vitest";
import { lookupRaagaByTitle, normalizeTitle, titleScore, type IndexedSong } from "./titleLookup";

const index: IndexedSong[] = [
  { title: "Man Tarpat Hari Darshan Ko Aaj", movie: "Baiju Bawra", raagaId: "malkauns", source: "library" },
  { title: "Kahe Tarse Naina", movie: "Baiju Bawra", raagaId: "yaman", source: "library" },
  { title: "Jyoti Kalash Chhalke", movie: "Bhabhi Ki Chudiyan", raagaId: "bhupali", source: "approved" },
];

describe("normalizeTitle", () => {
  it("folds romanisation variants and noise", () => {
    expect(normalizeTitle("Piyaa Bin (From 'Abhimaan') [Official Video]")).toBe(normalizeTitle("Piya Bin"));
    expect(normalizeTitle("Jhanaq")).toBe(normalizeTitle("Jhanak"));
  });
});

describe("lookupRaagaByTitle", () => {
  it("exact title → confidence 1", () => {
    const [s] = lookupRaagaByTitle("Kahe Tarse Naina", index);
    expect(s).toMatchObject({ raagaId: "yaman", confidence: 1, verified: true, source: "library" });
  });
  it("partial / differently spelled title still matches", () => {
    expect(lookupRaagaByTitle("man tarpat hari darshan", index)[0]?.raagaId).toBe("malkauns");
    expect(lookupRaagaByTitle("Jyoti Kalash Chalke", index)[0]?.raagaId).toBe("bhupali");
  });
  it("YouTube-style title containing the song title matches", () => {
    expect(lookupRaagaByTitle("Kahe Tarse Naina | Baiju Bawra | Lata Mangeshkar | Full Song HD", index)[0]?.raagaId).toBe("yaman");
  });
  it("unrelated or too-short input returns nothing", () => {
    expect(lookupRaagaByTitle("Tum Hi Ho", index)).toEqual([]);
    expect(lookupRaagaByTitle("ka", index)).toEqual([]);
  });
  it("scores are bounded 0–1", () => {
    expect(titleScore("x", "")).toBe(0);
    expect(titleScore("kahe tarse", "Kahe Tarse Naina")).toBeLessThanOrEqual(1);
  });
});
