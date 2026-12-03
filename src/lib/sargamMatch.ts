// Phase 3, layer 3: score typed sargam against each raaga's grammar.
// Pure and deterministic; runs in tests. Returns the top matches, each with
// plain-language reasons, and flags same-scale raagas (identical note set)
// so the UI always shows both and the phrase that tells them apart.
//
// Weights (sum 1): note fit, pakad phrases, up/down movement, vadi/samvadi.
// Tuned on the synthetic set; re-tune once the real 30-song set is filled.

import type { RaagaWithGrammar } from "@/data/raagas";
import { SWARA_NAMES, grammarToken, pitchIndex, type SargamToken } from "./sargamParse";

export const WEIGHTS = { notes: 0.35, pakad: 0.3, movement: 0.2, vadi: 0.15 } as const;
export const MIN_NOTES = 5;

export interface SargamMatch {
  raagaId: string;
  score: number; // 0..1
  parts: { notes: number; pakad: number; movement: number; vadi: number };
  why: string[];
}

export interface SameScaleNote {
  raagaId: string;
  sameAs: string;
  /** A pakad phrase of raagaId's to listen for. */
  listenFor: string;
}

export interface SargamResult {
  top: SargamMatch[];
  sameScale: SameScaleNote[];
  /** Too few notes to say much; UI should ask for more. */
  tooShort: boolean;
}

type Tok = SargamToken;

const toks = (arr: string[]): Tok[] => arr.map(grammarToken).filter((t): t is Tok => !!t);
const phraseToks = (p: string) => toks(p.split(/\s+/).filter(Boolean));
const name = (s: string) => SWARA_NAMES[s] ?? s;

export function noteSet(r: RaagaWithGrammar): Set<string> {
  const g = r.grammar;
  return new Set([...toks(g.aarohan), ...toks(g.avarohan), ...g.pakad.flatMap(phraseToks)].map(t => t.swara));
}

const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every(x => b.has(x));

/** Longest common subsequence of swara letters (octave ignored). */
function lcs(a: string[], b: string[]): number {
  const dp = Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Best fraction of a phrase found, in order, inside a short window of the input. */
function phraseFit(input: string[], phrase: string[]): number {
  if (phrase.length < 2 || input.length < 2) return 0;
  const win = phrase.length + 2;
  let best = 0;
  for (let s = 0; s <= Math.max(0, input.length - phrase.length); s++) {
    const f = lcs(phrase, input.slice(s, s + win)) / phrase.length;
    if (f > best) best = f;
    if (best === 1) break;
  }
  // Two-note phrases are weak evidence.
  return best * Math.min(1, phrase.length / 4);
}

/** Pairs of raaga notes adjacent in pitch, and whether aarohan/avarohan allow that step. */
function stepRules(r: RaagaWithGrammar) {
  const up = new Set<string>();
  const down = new Set<string>();
  const add = (set: Set<string>, seq: Tok[]) => {
    for (let i = 1; i < seq.length; i++) set.add(`${seq[i - 1].swara}>${seq[i].swara}`);
  };
  add(up, toks(r.grammar.aarohan));
  add(down, toks(r.grammar.avarohan));
  // Pakad steps are idiomatic in either direction.
  for (const p of r.grammar.pakad) {
    const t = phraseToks(p);
    for (let i = 1; i < t.length; i++) {
      const k = `${t[i - 1].swara}>${t[i].swara}`;
      (pitchIndex(t[i]) > pitchIndex(t[i - 1]) ? up : down).add(k);
    }
  }
  return { up, down };
}

function scoreRaaga(r: RaagaWithGrammar, input: Tok[]): SargamMatch {
  const set = noteSet(r);
  const letters = input.map(t => t.swara);
  const why: { w: number; text: string }[] = [];

  // 1. Note fit: share of typed notes the raaga uses; some credit for coverage.
  const inCount = letters.filter(s => set.has(s)).length;
  const inFrac = inCount / letters.length;
  const distinct = new Set(letters);
  const coverage = [...set].filter(s => distinct.has(s)).length / set.size;
  const varjitHit = r.grammar.varjit.filter(v => distinct.has(v));
  let notes = 0.8 * inFrac + 0.2 * coverage;
  if (varjitHit.length) notes *= 0.7;
  const outside = [...distinct].filter(s => !set.has(s));
  if (!outside.length) why.push({ w: 0.9, text: "Uses all the notes you typed" });
  else why.push({ w: -1, text: `Doesn't use ${outside.map(name).join(", ")}` });

  // 2. Pakad: best phrase match.
  let pakad = 0;
  let bestPhrase = "";
  for (const p of r.grammar.pakad) {
    const f = phraseFit(letters, phraseToks(p).map(t => t.swara));
    if (f > pakad) { pakad = f; bestPhrase = p; }
  }
  if (pakad >= 0.75) why.push({ w: pakad + 0.5, text: `Matches its pakad “${bestPhrase}”` });
  else if (pakad >= 0.5) why.push({ w: pakad, text: `Partly matches its pakad “${bestPhrase}”` });

  // 3. Movement: steps between notes adjacent in the raaga's scale.
  const order = [...set].sort((a, b) => pitchIndex({ swara: a, octave: 0 }) - pitchIndex({ swara: b, octave: 0 }));
  const { up, down } = stepRules(r);
  let judged = 0;
  let ok = 0;
  for (let i = 1; i < input.length; i++) {
    const a = input[i - 1], b = input[i];
    if (!set.has(a.swara) || !set.has(b.swara) || a.swara === b.swara) continue;
    const ia = order.indexOf(a.swara), ib = order.indexOf(b.swara);
    if (Math.abs(ia - ib) !== 1 && Math.abs(ia - ib) !== order.length - 1) continue;
    judged++;
    const key = `${a.swara}>${b.swara}`;
    if ((pitchIndex(b) > pitchIndex(a) ? up : down).has(key)) ok++;
  }
  const movement = judged ? ok / judged : 0.6;
  if (judged >= 3 && movement >= 0.8) why.push({ w: 0.7, text: "Rises and falls the way its aarohan/avarohan do" });

  // 4. Vadi/samvadi emphasis relative to an even spread.
  const vs = letters.filter(s => s === r.grammar.vadi || s === r.grammar.samvadi).length / letters.length;
  const vadi = Math.min(1, (vs * set.size) / 4);
  if (vadi >= 0.75) why.push({ w: 0.6, text: `Leans on ${name(r.grammar.vadi)} and ${name(r.grammar.samvadi)} (vadi, samvadi)` });

  const score = WEIGHTS.notes * notes + WEIGHTS.pakad * pakad + WEIGHTS.movement * movement + WEIGHTS.vadi * vadi;
  return {
    raagaId: r.id,
    score: Math.round(score * 1000) / 1000,
    parts: { notes, pakad, movement, vadi },
    why: why.filter(x => x.w > 0).sort((a, b) => b.w - a.w).slice(0, 3).map(x => x.text)
      .concat(why.filter(x => x.w < 0).map(x => x.text)).slice(0, 3),
  };
}

export function matchSargam(raagas: RaagaWithGrammar[], input: Tok[], topN = 3): SargamResult {
  const usable = input.filter(t => t.swara);
  if (!usable.length) return { top: [], sameScale: [], tooShort: true };
  const all = raagas.filter(r => r.grammar).map(r => scoreRaaga(r, usable))
    .sort((a, b) => b.score - a.score || a.raagaId.localeCompare(b.raagaId));
  const top = all.slice(0, topN);

  // Same-scale raagas: identical note set. Always surface the closest one.
  const byId = new Map(raagas.map(r => [r.id, r]));
  const sets = new Map(raagas.filter(r => r.grammar).map(r => [r.id, noteSet(r)]));
  const sameScale: SameScaleNote[] = [];
  const shown = new Set(top.map(m => m.raagaId));
  for (const m of top) {
    const mySet = sets.get(m.raagaId)!;
    const twin = all.find(o => o.raagaId !== m.raagaId && sameSet(mySet, sets.get(o.raagaId)!));
    if (!twin) continue;
    if (sameScale.some(s => (s.raagaId === twin.raagaId && s.sameAs === m.raagaId) || (s.raagaId === m.raagaId && s.sameAs === twin.raagaId))) continue;
    sameScale.push({ raagaId: twin.raagaId, sameAs: m.raagaId, listenFor: byId.get(twin.raagaId)!.grammar.pakad[0] });
    if (!shown.has(twin.raagaId)) { top.push(twin); shown.add(twin.raagaId); }
  }
  return { top, sameScale, tooShort: usable.length < MIN_NOTES };
}

/** Raaga ids grouped by identical note set (size ≥ 2). */
export function sameScaleGroups(raagas: RaagaWithGrammar[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const r of raagas.filter(x => x.grammar)) {
    const key = [...noteSet(r)].sort().join("");
    groups.set(key, [...(groups.get(key) ?? []), r.id]);
  }
  return [...groups.values()].filter(g => g.length > 1);
}
