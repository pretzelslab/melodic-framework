import { DEMO_RAAGAS } from "@/data/raagas";
import { CURATED_SONGS } from "@/data/songIndex";
import { referenceSongs } from "./referenceSongs";
import type { IndexedSong } from "./titleLookup";

const index: IndexedSong[] = CURATED_SONGS.map(c => ({ title: c.title, movie: c.movie, raagaId: c.raagaId, source: "curated" as const }));

describe("referenceSongs", () => {
  it("puts library songs first, then curated rows, capped at the limit", () => {
    const yaman = DEMO_RAAGAS.find(r => r.id === "yaman")!;
    const refs = referenceSongs(yaman, index, { limit: 3 });
    expect(refs.length).toBe(3);
    expect(refs[0].title).toBe(yaman.songs[0].title);
    for (const r of refs) expect(r.searchUrl).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=/);
  });

  it("only uses songs of that raaga and skips the song being identified", () => {
    const yaman = DEMO_RAAGAS.find(r => r.id === "yaman")!;
    const curatedYaman = index.filter(s => s.raagaId === "yaman");
    const refs = referenceSongs({ id: "yaman", songs: [] }, index, { exclude: curatedYaman[0].title, limit: 50 });
    expect(refs.map(r => r.title)).not.toContain(curatedYaman[0].title);
    expect(refs.length).toBe(new Set(curatedYaman.slice(1).map(s => s.title.toLowerCase())).size);
    expect(yaman).toBeTruthy();
  });

  it("gives every raaga at least one reference song", () => {
    for (const r of DEMO_RAAGAS) expect([r.id, referenceSongs(r, index).length > 0]).toEqual([r.id, true]);
  });
});
