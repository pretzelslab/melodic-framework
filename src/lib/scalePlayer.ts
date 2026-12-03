// Phase 2 (listen and compare): plays aarohan / avarohan / pakad over a
// synthesised tanpura drone with plain Web Audio (no dependencies, no audio
// files). The AudioContext is created on the first user tap, which mobile
// browsers require before any sound.

import { buildSchedule, swaraToHz } from "./swaraAudio";

type Ctx = AudioContext;

function createContext(): Ctx | null {
  if (typeof window === "undefined") return null;
  const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return C ? new C() : null;
}

export function isAudioSupported(): boolean {
  return typeof window !== "undefined" && !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);
}

/** Harmonium-like voice: triangle + quiet sawtooth through a low-pass filter. */
function playVoice(ctx: Ctx, out: AudioNode, hz: number, at: number, dur: number) {
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2200;
  filter.connect(gain);
  gain.connect(out);

  for (const [type, level] of [["triangle", 0.5], ["sawtooth", 0.12]] as const) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = hz;
    g.gain.value = level;
    osc.connect(g);
    g.connect(filter);
    osc.start(at);
    osc.stop(at + dur + 0.1);
  }
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.35, at + 0.02);
  gain.gain.setValueAtTime(0.3, at + Math.max(0.03, dur - 0.08));
  gain.gain.linearRampToValueAtTime(0, at + dur);
}

/** One tanpura pluck: bright attack, long decay. */
function pluck(ctx: Ctx, out: AudioNode, hz: number, at: number) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = hz;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(3000, at);
  filter.frequency.exponentialRampToValueAtTime(600, at + 2);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.06, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 2.6);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  osc.start(at);
  osc.stop(at + 2.7);
}

const PLUCK_GAP = 0.65; // seconds between strings
const CYCLE = PLUCK_GAP * 4;

export class ScalePlayer {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private melody: GainNode | null = null;
  private droneTimer: ReturnType<typeof setInterval> | null = null;
  private seqToken = 0;

  private ensure(): Ctx | null {
    if (!this.ctx) {
      this.ctx = createContext();
      if (!this.ctx) return null;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /**
   * Tanpura tuning: first string (Pa / Ma / Ni, lower octave), Sa, Sa, lower Sa.
   * Restarts if already running so Sa changes take effect.
   */
  startDrone(saHz: number, firstString: string) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    this.stopDrone();
    const first = swaraToHz(`.${firstString}`, saHz) ?? saHz / 2;
    const strings = [first, saHz, saHz, saHz / 2];
    const out = this.master;
    const scheduleCycle = (t0: number) => strings.forEach((hz, i) => pluck(ctx, out, hz, t0 + i * PLUCK_GAP));
    let next = ctx.currentTime + 0.05;
    scheduleCycle(next);
    next += CYCLE;
    this.droneTimer = setInterval(() => {
      // Keep one cycle scheduled ahead; setInterval drift doesn't matter.
      while (next < ctx.currentTime + CYCLE) {
        scheduleCycle(next);
        next += CYCLE;
      }
    }, (CYCLE * 1000) / 2);
  }

  stopDrone() {
    if (this.droneTimer) clearInterval(this.droneTimer);
    this.droneTimer = null;
  }

  get droneOn(): boolean {
    return this.droneTimer !== null;
  }

  /** Play swaras in order. Resolves when done or when interrupted by stop()/another play. */
  playSequence(tokens: string[], saHz: number, noteSec = 0.45): Promise<void> {
    const ctx = this.ensure();
    if (!ctx || !this.master) return Promise.resolve();
    this.stopMelody();
    const token = ++this.seqToken;
    this.melody = ctx.createGain();
    this.melody.connect(this.master);
    const t0 = ctx.currentTime + 0.05;
    const notes = buildSchedule(tokens, saHz, noteSec);
    for (const n of notes) playVoice(ctx, this.melody, n.hz, t0 + n.start, n.duration);
    const total = notes.length ? notes[notes.length - 1].start + notes[notes.length - 1].duration : 0;
    return new Promise(resolve => {
      setTimeout(() => {
        if (token === this.seqToken) this.melody = null;
        resolve();
      }, (total + 0.1) * 1000);
    });
  }

  stopMelody() {
    this.seqToken++;
    if (this.melody && this.ctx) {
      // Cut quickly without a click.
      const g = this.melody;
      g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      setTimeout(() => g.disconnect(), 150);
    }
    this.melody = null;
  }

  stop() {
    this.stopMelody();
    this.stopDrone();
  }
}
