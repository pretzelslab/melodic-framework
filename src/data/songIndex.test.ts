import { describe, it, expect } from "vitest";
import { CURATED_SONGS, FILM_COMPOSER_KEYS, SOURCES } from "./songIndex";
import { DEMO_RAAGAS } from "./raagas";
import { lookupRaagaByTitle, normalizeTitle } from "@/lib/titleLookup";

const ids = new Set(DEMO_RAAGAS.map(r => r.id));
const index = CURATED_SONGS.map(c => ({ ...c, source: "curated" as const, sourceUrl: SOURCES[c.sourceKey].url }));

describe("curated song index", () => {
  it("has 150+ rows, each with a known raaga and a source", () => {
    expect(CURATED_SONGS.length).toBeGreaterThanOrEqual(150);
    for (const c of CURATED_SONGS) {
      expect(ids.has(c.raagaId), `${c.title} → ${c.raagaId}`).toBe(true);
      expect(SOURCES[c.sourceKey]?.url).toMatch(/^https:\/\//);
    }
  });

  it("has no song+film listed under two raagas", () => {
    const seen = new Map<string, string>();
    for (const c of CURATED_SONGS) {
      const k = normalizeTitle(`${c.title} ${c.movie}`);
      if (seen.has(k)) expect(seen.get(k)).toBe(c.raagaId);
      seen.set(k, c.raagaId);
    }
  });

  it("finds the right raaga for its own titles ≥80% of the time", () => {
    const hits = CURATED_SONGS.filter(c => lookupRaagaByTitle(c.title, index)[0]?.raagaId === c.raagaId).length;
    expect(hits / CURATED_SONGS.length).toBeGreaterThanOrEqual(0.8);
  });

  it("handles common alternate spellings", () => {
    expect(lookupRaagaByTitle("lag ja gale", index)[0]?.raagaId).toBe("pahadi");
    expect(lookupRaagaByTitle("Moh Moh ke Dhage", index)[0]?.raagaId).toBe("yaman");
    expect(lookupRaagaByTitle("piya tose naina laage re", index)[0]?.raagaId).toBe("khamaj");
  });

  it("keys every film composer to a film in the index", () => {
    const films = new Set(CURATED_SONGS.map(c => c.movie));
    for (const f of FILM_COMPOSER_KEYS) expect(films.has(f), f).toBe(true);
  });

  it("has a sourced composer for most rows", () => {
    const withComposer = CURATED_SONGS.filter(c => c.composer).length;
    expect(withComposer / CURATED_SONGS.length).toBeGreaterThanOrEqual(0.9);
    expect(CURATED_SONGS.find(c => c.title === "Lag Jaa Gale")?.composer).toBe("Madan Mohan");
  });
});
