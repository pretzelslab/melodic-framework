import { describe, expect, it } from "vitest";
import { DEMO_RAAGAS } from "@/data/raagas";
import { SARGAM_TEST_SET } from "@/data/sargamTestSet";
import { parseSargam, grammarToken, type SargamToken } from "./sargamParse";
import { matchSargam, sameScaleGroups } from "./sargamMatch";

describe("parseSargam", () => {
  it("reads grammar notation with octaves", () => {
    const p = parseSargam(".N S r G M D N S'");
    expect(p.unrecognised).toEqual([]);
    expect(p.tokens.map(t => t.swara).join("")).toBe("NSrGMDNS");
    expect(p.tokens[0].octave).toBe(-1);
    expect(p.tokens.at(-1)!.octave).toBe(1);
  });

  it("reads names; case marks komal/tivra", () => {
    const p = parseSargam("Sa re Ga Ma MA Pa dha Ni, Sa'");
    expect(p.tokens.map(t => t.swara)).toEqual(["S", "r", "G", "m", "M", "P", "d", "N", "S"]);
  });

  it("reports junk instead of dropping it", () => {
    const p = parseSargam("S R x7 G");
    expect(p.unrecognised).toEqual(["x7"]);
    expect(p.tokens).toHaveLength(3);
  });
});

describe("matchSargam basics", () => {
  const t = (s: string) => parseSargam(s).tokens;

  it("returns 3 matches with reasons", () => {
    const r = matchSargam(DEMO_RAAGAS, t("S R G P D S' D P G R S"));
    expect(r.top.length).toBeGreaterThanOrEqual(3);
    expect(r.top[0].why.length).toBeGreaterThan(0);
  });

  it("flags too-short input", () => {
    expect(matchSargam(DEMO_RAAGAS, t("S R G")).tooShort).toBe(true);
  });

  it("always shows both raagas of a same-scale pair", () => {
    const r = matchSargam(DEMO_RAAGAS, t(".N r G M D N S' N D M G r S"));
    const ids = r.top.map(m => m.raagaId);
    expect(ids).toContain("marwa");
    expect(ids).toContain("puriya");
    expect(r.sameScale.length).toBeGreaterThan(0);
  });

  it("finds same-scale groups in the grammar", () => {
    const flat = sameScaleGroups(DEMO_RAAGAS).flat();
    expect(flat).toEqual(expect.arrayContaining(["marwa", "puriya"]));
  });
});

// --- Eval -------------------------------------------------------------------

function accuracy(cases: { raagaId: string; tokens: SargamToken[] }[]) {
  let top1 = 0, top3 = 0;
  const misses: string[] = [];
  for (const c of cases) {
    const ids = matchSargam(DEMO_RAAGAS, c.tokens).top.slice(0, 3).map(m => m.raagaId);
    if (ids[0] === c.raagaId) top1++;
    if (ids.includes(c.raagaId)) top3++;
    else misses.push(`${c.raagaId}→${ids.join(",")}`);
  }
  return { top1: top1 / cases.length, top3: top3 / cases.length, misses };
}

/** Deterministic PRNG so the synthetic set is stable. */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/**
 * SYNTHETIC set: melodies built from each raaga's own grammar plus noise
 * (a wrong note, dropped notes). It checks the matcher is wired correctly
 * and robust to noise. It is partly circular, so it does NOT prove real-song
 * accuracy; the real 30-song set does that.
 */
function syntheticCases(perRaaga = 3) {
  const out: { raagaId: string; tokens: SargamToken[] }[] = [];
  const chrom = ["S", "r", "R", "g", "G", "m", "M", "P", "d", "D", "n", "N"];
  for (const r of DEMO_RAAGAS) {
    const rand = rng(r.id.length * 7919 + r.id.charCodeAt(0));
    const g = r.grammar;
    const tk = (a: string[]) => a.map(grammarToken).filter((x): x is SargamToken => !!x);
    for (let k = 0; k < perRaaga; k++) {
      const pk = tk(g.pakad[Math.floor(rand() * g.pakad.length)].split(" "));
      const up = tk(g.aarohan);
      const dn = tk(g.avarohan);
      const a0 = Math.floor(rand() * Math.max(1, up.length - 4));
      const d0 = Math.floor(rand() * Math.max(1, dn.length - 4));
      let mel = [...up.slice(a0, a0 + 4 + Math.floor(rand() * 3)), ...pk, ...dn.slice(d0, d0 + 4 + Math.floor(rand() * 3))];
      // Noise: drop one note, change one note to a chromatic neighbour.
      mel = mel.filter((_, i) => i !== Math.floor(rand() * mel.length));
      const j = Math.floor(rand() * mel.length);
      const ci = chrom.indexOf(mel[j].swara);
      mel[j] = { ...mel[j], swara: chrom[(ci + (rand() < 0.5 ? 1 : 11)) % 12] };
      out.push({ raagaId: r.id, tokens: mel });
    }
  }
  return out;
}

describe("sargam eval", () => {
  it("synthetic set (wiring + noise check)", () => {
    const res = accuracy(syntheticCases());
    console.info(`[sargam eval] synthetic n=${DEMO_RAAGAS.length * 3} top1=${res.top1.toFixed(2)} top3=${res.top3.toFixed(2)}`);
    expect(res.top1).toBeGreaterThanOrEqual(0.7);
    expect(res.top3).toBeGreaterThanOrEqual(0.9);
  });

  const filled = SARGAM_TEST_SET.filter(s => s.sargam.trim());
  const realTest = filled.length >= 30 ? it : it.skip;
  realTest(`real 30-song set (${filled.length}/30 filled)`, () => {
    const res = accuracy(filled.map(s => ({ raagaId: s.raagaId, tokens: parseSargam(s.sargam).tokens })));
    console.info(`[sargam eval] real top1=${res.top1.toFixed(2)} top3=${res.top3.toFixed(2)} misses=${res.misses.join(" ")}`);
    expect(res.top1).toBeGreaterThanOrEqual(0.7);
    expect(res.top3).toBeGreaterThanOrEqual(0.9);
  });

  it("test set rows point at real raagas", () => {
    const ids = new Set(DEMO_RAAGAS.map(r => r.id));
    for (const s of SARGAM_TEST_SET) expect(ids.has(s.raagaId)).toBe(true);
    expect(SARGAM_TEST_SET).toHaveLength(30);
  });
});
