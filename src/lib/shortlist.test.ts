import { DEMO_RAAGAS } from "@/data/raagas";
import { moodTags, shortlistRaagas, timeBucket } from "./shortlist";

describe("shortlist", () => {
  it("maps every library time to a bucket", () => {
    for (const r of DEMO_RAAGAS) expect([r.id, timeBucket(r.time)]).not.toEqual([r.id, null]);
  });

  it("gives every library raaga at least one mood tag", () => {
    for (const r of DEMO_RAAGAS) expect([r.id, moodTags(r.mood).size > 0]).toEqual([r.id, true]);
  });

  it("returns all raagas when no filters are set", () => {
    const res = shortlistRaagas(DEMO_RAAGAS);
    expect(res.raagas).toHaveLength(DEMO_RAAGAS.length);
    expect(res.fellBack).toBe(false);
  });

  it("ranks time + mood matches first and caps the list", () => {
    const res = shortlistRaagas(DEMO_RAAGAS, { time: "evening", moods: ["romantic"] }, 6);
    expect(res.raagas.length).toBeLessThanOrEqual(6);
    expect(res.raagas.map(r => r.id)).toContain("yaman");
    const first = res.raagas[0];
    expect(["evening", "any"]).toContain(timeBucket(first.time));
  });

  it("'Any time' raagas match every time bucket", () => {
    const anyTime = DEMO_RAAGAS.find(r => r.time === "Any time")!;
    const res = shortlistRaagas(DEMO_RAAGAS, { time: "dawn" }, 50);
    expect(res.raagas).toContain(anyTime);
  });

  it("never returns an empty list", () => {
    const res = shortlistRaagas([{ id: "x", time: "Night", mood: "Joyful" }], { time: "dawn", moods: ["sad"] });
    expect(res.raagas).toHaveLength(1);
    expect(res.fellBack).toBe(true);
  });
});
