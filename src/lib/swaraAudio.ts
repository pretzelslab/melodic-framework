// Phase 2 (listen and compare): swara notation → frequencies.
// Notation matches src/data/grammar.ts: S r R g G m M P d D n N
// (lowercase = komal, M = tivra), "." prefix = lower octave, "'" suffix = upper.
// Pure functions only, so they run in tests without Web Audio.

import type { RaagaGrammar } from "@/data/raagas";

/** Just-intonation ratios relative to Sa. */
export const SWARA_RATIOS: Record<string, number> = {
  S: 1,
  r: 16 / 15,
  R: 9 / 8,
  g: 6 / 5,
  G: 5 / 4,
  m: 4 / 3,
  M: 45 / 32,
  P: 3 / 2,
  d: 8 / 5,
  D: 5 / 3,
  n: 9 / 5,
  N: 15 / 8,
};

export interface ParsedSwara {
  swara: string;
  /** -1 lower, 0 middle, +1 upper (more dots / quotes go further). */
  octave: number;
}

/** Parse ".N", "S'", "r" etc. Returns null for anything that isn't a swara. */
export function parseSwara(token: string): ParsedSwara | null {
  const m = /^(\.*)([SrRgGmMPdDnN])('*)$/.exec(token.trim());
  if (!m) return null;
  return { swara: m[2], octave: m[3].length - m[1].length };
}

export function swaraToHz(token: string, saHz: number): number | null {
  const p = parseSwara(token);
  if (!p) return null;
  return saHz * SWARA_RATIOS[p.swara] * Math.pow(2, p.octave);
}

/** Split a pakad phrase ("m M d M m G") into tokens. */
export function phraseTokens(phrase: string): string[] {
  return phrase.split(/\s+/).filter(Boolean);
}

// Sa presets: the 12 notes of octave 3 (equal temperament, A4 = 440).
export const SA_NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
export type SaNote = (typeof SA_NOTES)[number];
export const DEFAULT_SA: SaNote = "C#";

export function saNoteToHz(note: SaNote): number {
  const i = SA_NOTES.indexOf(note);
  // A3 = 220 Hz sits at index 9; C3 = 220 * 2^(-9/12) ≈ 130.8 Hz.
  return 220 * Math.pow(2, (i - 9) / 12);
}

export interface ScheduledNote {
  token: string;
  hz: number;
  /** Seconds from sequence start. */
  start: number;
  duration: number;
}

/** Rest token: a pause of one note length (used between pakad phrases). */
export const REST = "-";

/**
 * Turn a list of swaras into timed notes. "-" is a one-note rest; other
 * unknown tokens are skipped. The last note is held twice as long so
 * phrases sound finished.
 */
export function buildSchedule(tokens: string[], saHz: number, noteSec = 0.45): ScheduledNote[] {
  const out: ScheduledNote[] = [];
  let t = 0;
  for (const token of tokens) {
    if (token === REST) {
      t += noteSec;
      continue;
    }
    const hz = swaraToHz(token, saHz);
    if (hz === null) continue;
    out.push({ token, hz, start: t, duration: noteSec * 0.95 });
    t += noteSec;
  }
  if (out.length) out[out.length - 1].duration = noteSec * 2;
  return out;
}

/** Pakad phrases played one after another with a rest between. */
export function pakadTokens(pakad: string[]): string[] {
  return pakad.flatMap((p, i) => (i ? [REST, ...phraseTokens(p)] : phraseTokens(p)));
}

/** Aarohan then avarohan, with a rest at the top. */
export function scaleTokens(g: Pick<RaagaGrammar, "aarohan" | "avarohan">): string[] {
  return [...g.aarohan, REST, ...g.avarohan];
}

/** All swaras (octave ignored) a raaga uses, from aarohan + avarohan. */
export function scaleSwaras(g: Pick<RaagaGrammar, "aarohan" | "avarohan">): Set<string> {
  const out = new Set<string>();
  for (const t of [...g.aarohan, ...g.avarohan]) {
    const p = parseSwara(t);
    if (p) out.add(p.swara);
  }
  return out;
}

/**
 * Tanpura's first string: Pa normally; Ma when the raaga omits Pa
 * (Malkauns, Lalit); Ni when it has neither (Marwa). Sa only as a last resort.
 */
export function droneSwara(g: Pick<RaagaGrammar, "aarohan" | "avarohan">): "P" | "m" | "N" | "S" {
  const s = scaleSwaras(g);
  if (s.has("P")) return "P";
  if (s.has("m")) return "m";
  if (s.has("N")) return "N";
  return "S";
}
