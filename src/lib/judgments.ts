// Phase 2: store each listen-and-compare pick as a labelled judgment
// (the dataset that compounds). Anon can only insert; see
// supabase/melodic-judgments.sql. Saving never blocks the song submission.

import { db } from "./supabase";
import type { IdentifyResult } from "@/components/IdentifyStepper";

export interface JudgmentRow {
  song_title: string;
  movie: string | null;
  identify_method: "listen_compare" | "sargam";
  chosen_raaga_id: string | null;
  submitted_raaga_id: string;
  shortlist: string[];
  /** Narrow-step answers; for sargam picks also the typed sargam (≤300 chars). */
  filters: IdentifyResult["filters"] & { sargam?: string };
  played: string[];
  sa_hz: number;
}

export function toJudgmentRow(
  r: IdentifyResult,
  song: { title: string; movie?: string; submittedRaagaId: string },
): JudgmentRow {
  return {
    song_title: song.title.trim().slice(0, 200),
    movie: song.movie?.trim().slice(0, 200) || null,
    identify_method: r.method ?? "listen_compare",
    chosen_raaga_id: r.raagaId,
    submitted_raaga_id: song.submittedRaagaId,
    shortlist: r.shortlist.slice(0, 40),
    filters: r.sargam ? { ...r.filters, sargam: r.sargam.slice(0, 300) } : r.filters,
    played: r.played.slice(0, 40),
    sa_hz: r.saHz,
  };
}

/** Fire and forget; returns false on failure (logged, never shown). */
export async function saveJudgment(row: JudgmentRow): Promise<boolean> {
  try {
    const { error } = await db.from("melodic_judgments").insert(row);
    if (error) console.warn("[melodic] judgment not saved", error.message);
    return !error;
  } catch {
    return false;
  }
}
