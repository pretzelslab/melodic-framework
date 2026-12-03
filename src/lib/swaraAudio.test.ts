import { DEMO_RAAGAS } from "@/data/raagas";
import { buildSchedule, droneSwara, pakadTokens, parseSwara, phraseTokens, saNoteToHz, swaraToHz } from "./swaraAudio";

describe("swaraAudio", () => {
  it("parses octave marks", () => {
    expect(parseSwara(".N")).toEqual({ swara: "N", octave: -1 });
    expect(parseSwara("S'")).toEqual({ swara: "S", octave: 1 });
    expect(parseSwara("M")).toEqual({ swara: "M", octave: 0 });
    expect(parseSwara("X")).toBeNull();
    expect(parseSwara("")).toBeNull();
  });

  it("uses just-intonation ratios and octaves", () => {
    expect(swaraToHz("S", 200)).toBe(200);
    expect(swaraToHz("P", 200)).toBeCloseTo(300);
    expect(swaraToHz("S'", 200)).toBe(400);
    expect(swaraToHz(".P", 200)).toBeCloseTo(150);
    expect(swaraToHz("M", 200)!).toBeGreaterThan(swaraToHz("m", 200)!);
  });

  it("maps Sa presets to octave 3", () => {
    expect(saNoteToHz("A")).toBeCloseTo(220);
    expect(saNoteToHz("C")).toBeCloseTo(130.81, 1);
    expect(saNoteToHz("C#")).toBeCloseTo(138.59, 1);
  });

  it("schedules notes in order, skipping bad tokens, holding the last", () => {
    const s = buildSchedule(["S", "??", "R", "G"], 200, 0.5);
    expect(s.map(n => n.token)).toEqual(["S", "R", "G"]);
    expect(s.map(n => n.start)).toEqual([0, 0.5, 1]);
    expect(s[2].duration).toBe(1);
  });

  it("treats '-' as a rest between phrases", () => {
    const s = buildSchedule(pakadTokens(["S R", "G"]), 200, 0.5);
    expect(s.map(n => [n.token, n.start])).toEqual([["S", 0], ["R", 0.5], ["G", 1.5]]);
  });

  it("every raaga's aarohan, avarohan and pakad are playable notation", () => {
    for (const r of DEMO_RAAGAS) {
      const g = r.grammar;
      const tokens = [...g.aarohan, ...g.avarohan, ...g.pakad.flatMap(phraseTokens)];
      for (const t of tokens) expect([r.id, t, parseSwara(t)]).not.toEqual([r.id, t, null]);
    }
  });

  it("picks the drone's first string by what the raaga uses", () => {
    const by = (id: string) => DEMO_RAAGAS.find(r => r.id === id)!.grammar;
    expect(droneSwara(by("yaman"))).toBe("P");
    expect(droneSwara(by("malkauns"))).toBe("m");
    expect(droneSwara(by("lalit"))).toBe("m");
    expect(droneSwara(by("marwa"))).toBe("N");
  });
});
