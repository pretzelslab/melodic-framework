// Phase 2, layer 2: "Help me find the raaga" — listen and compare.
// Narrow (optional questions) → Compare (hear scale, pakad, reference songs)
// → pick. Only prefills the raaga picker; admin approval is unchanged.

import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, ExternalLink, Ear, X } from "lucide-react";
import type { RaagaWithGrammar as Raaga } from "@/data/raagas";
import { GRAMMAR_REVIEWED } from "@/data/grammar";
import type { IndexedSong } from "@/lib/titleLookup";
import { MOOD_TAGS, TIME_BUCKETS, shortlistRaagas, type MoodTag, type TimeBucket } from "@/lib/shortlist";
import { referenceSongs } from "@/lib/referenceSongs";
import { DEFAULT_SA, SA_NOTES, droneSwara, pakadTokens, saNoteToHz, scaleTokens, type SaNote } from "@/lib/swaraAudio";
import { ScalePlayer, isAudioSupported } from "@/lib/scalePlayer";
import { parseSargam } from "@/lib/sargamParse";
import { MIN_NOTES, matchSargam } from "@/lib/sargamMatch";

export interface IdentifyResult {
  /** null = "Not sure". */
  raagaId: string | null;
  shortlist: string[];
  filters: { time: TimeBucket | null; moods: MoodTag[] };
  /** Raagas whose scale or pakad the visitor actually played. */
  played: string[];
  saHz: number;
  /** How the pick was made; absent = listen and compare. */
  method?: "listen_compare" | "sargam";
  /** Typed sargam, for sargam picks. */
  sargam?: string;
}

type Playing = { raagaId: string; what: "scale" | "pakad" } | null;

const chip = (on: boolean) =>
  `px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
    on ? "bg-violet-600 text-white border-violet-600" : "border-border text-muted-foreground hover:border-violet-400"
  }`;

export default function IdentifyStepper({
  raagas,
  songIndex,
  songTitle,
  initialStep = "narrow",
  onPick,
  onClose,
}: {
  raagas: Raaga[];
  songIndex: IndexedSong[];
  songTitle?: string;
  /** Open straight on "type the sargam" when the visitor chose it. */
  initialStep?: "narrow" | "sargam";
  onPick: (result: IdentifyResult) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"narrow" | "compare" | "sargam">(initialStep);
  const [time, setTime] = useState<TimeBucket | null>(null);
  const [moods, setMoods] = useState<MoodTag[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [sa, setSa] = useState<SaNote>(DEFAULT_SA);
  const [droneOn, setDroneOn] = useState(false);
  const [playing, setPlaying] = useState<Playing>(null);
  const [openVideo, setOpenVideo] = useState<string | null>(null);
  const [sargam, setSargam] = useState("");
  const played = useRef(new Set<string>());
  const droneString = useRef<string>("P");
  const player = useRef<ScalePlayer | null>(null);
  const audioOk = isAudioSupported();
  const saHz = saNoteToHz(sa);

  useEffect(() => () => player.current?.stop(), []);

  const result = useMemo(() => shortlistRaagas(raagas, { time, moods }), [raagas, time, moods]);
  const shown = showAll ? raagas : result.raagas;
  const shownIds = new Set(shown.map(r => r.id));
  const parsed = useMemo(() => parseSargam(sargam), [sargam]);
  const sargamResult = useMemo(
    () => (parsed.tokens.length >= MIN_NOTES ? matchSargam(raagas, parsed.tokens) : null),
    [raagas, parsed],
  );

  function getPlayer() {
    if (!player.current) player.current = new ScalePlayer();
    return player.current;
  }

  async function play(r: Raaga, what: "scale" | "pakad") {
    const p = getPlayer();
    if (playing?.raagaId === r.id && playing.what === what) {
      p.stopMelody();
      setPlaying(null);
      return;
    }
    played.current.add(r.id);
    if (droneOn && droneString.current !== droneSwara(r.grammar)) {
      droneString.current = droneSwara(r.grammar);
      p.startDrone(saHz, droneString.current);
    }
    setPlaying({ raagaId: r.id, what });
    const tokens = what === "scale" ? scaleTokens(r.grammar) : pakadTokens(r.grammar.pakad);
    await p.playSequence(tokens, saHz);
    setPlaying(cur => (cur?.raagaId === r.id && cur.what === what ? null : cur));
  }

  function toggleDrone() {
    const p = getPlayer();
    if (droneOn) {
      p.stopDrone();
      setDroneOn(false);
    } else {
      const r = raagas.find(x => x.id === playing?.raagaId) ?? shown[0];
      droneString.current = r ? droneSwara(r.grammar) : "P";
      p.startDrone(saHz, droneString.current);
      setDroneOn(true);
    }
  }

  function changeSa(next: SaNote) {
    setSa(next);
    if (droneOn) getPlayer().startDrone(saNoteToHz(next), droneString.current);
  }

  function finish(raagaId: string | null) {
    player.current?.stop();
    const viaSargam = step === "sargam";
    onPick({
      raagaId,
      shortlist: viaSargam ? (sargamResult?.top.map(m => m.raagaId) ?? []) : shown.map(r => r.id),
      filters: { time, moods },
      played: [...played.current],
      saHz: Math.round(saHz * 100) / 100,
      ...(viaSargam ? { method: "sargam" as const, sargam: sargam.trim() } : {}),
    });
  }

  const playButtons = (r: Raaga) => (
    <div className="flex flex-wrap gap-1.5">
      {(["scale", "pakad"] as const).map(what => {
        const on = playing?.raagaId === r.id && playing.what === what;
        return (
          <button key={what} onClick={() => play(r, what)} disabled={!audioOk}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] disabled:opacity-40 ${
              on ? "border-violet-500 text-violet-600 bg-violet-500/10" : "border-border hover:border-violet-400"}`}>
            {on ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {what === "scale" ? "Scale" : "Pakad"}
          </button>
        );
      })}
      <span className="text-[10px] text-muted-foreground self-center font-mono truncate">{r.grammar.aarohan.join(" ")}</span>
    </div>
  );

  return (
    <div className="rounded-lg border border-violet-400/40 bg-background p-3 space-y-3" data-testid="identify-stepper">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400">
            <Ear className="w-3.5 h-3.5" /> Help me find the raaga
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {step === "narrow"
              ? "Answer what you can, or skip. Then listen and pick the closest match."
              : step === "sargam"
              ? "Type the notes of the opening line. We'll suggest the closest raagas and show why."
              : `Listen to each scale, then pick the one that sounds most like ${songTitle?.trim() ? `“${songTitle.trim()}”` : "your song"}.`}
          </p>
        </div>
        <button onClick={() => { player.current?.stop(); onClose(); }} aria-label="Close" className="text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      {step === "narrow" && (
        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono text-muted-foreground/70 uppercase tracking-wide mb-1.5">When does it feel like it belongs? (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              {TIME_BUCKETS.map(t => (
                <button key={t.id} className={chip(time === t.id)} aria-pressed={time === t.id}
                  onClick={() => setTime(time === t.id ? null : t.id)}>{t.label}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[10px] font-mono text-muted-foreground/70 uppercase tracking-wide mb-1.5">What's the feel? (pick any)</p>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_TAGS.map(m => {
                const on = moods.includes(m.id);
                return (
                  <button key={m.id} className={chip(on)} aria-pressed={on}
                    onClick={() => setMoods(on ? moods.filter(x => x !== m.id) : [...moods, m.id])}>{m.label}</button>
                );
              })}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setShowAll(false); setStep("compare"); }}
              className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold">
              {time || moods.length ? `Compare ${result.raagas.length} raagas` : "Skip, compare all raagas"}
            </button>
          </div>
          <button onClick={() => setStep("sargam")} className="w-full text-[11px] text-violet-600 hover:underline">
            I know the notes: type the sargam
          </button>
        </div>
      )}

      {step === "compare" && (
        <div className="space-y-2">
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <label className="flex items-center gap-1 text-muted-foreground">
              Sa
              <select value={sa} onChange={e => changeSa(e.target.value as SaNote)} aria-label="Sa pitch"
                className="px-1.5 py-0.5 rounded border border-border bg-background text-[11px]">
                {SA_NOTES.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <button onClick={toggleDrone} disabled={!audioOk} aria-pressed={droneOn} className={chip(droneOn)}>
              Tanpura drone {droneOn ? "on" : "off"}
            </button>
            <button onClick={() => setStep("narrow")} className="text-violet-600 hover:underline">Change answers</button>
            {!showAll && shown.length < raagas.length && (
              <button onClick={() => setShowAll(true)} className="text-violet-600 hover:underline">Show all {raagas.length}</button>
            )}
          </div>
          {!audioOk && <p className="text-[11px] text-rose-500">Your browser can't play audio here. Reference songs still work.</p>}
          {result.fellBack && !showAll && (
            <p className="text-[10px] text-muted-foreground">No raaga matched those answers, so here are all of them.</p>
          )}
          {!GRAMMAR_REVIEWED && (
            <p className="text-[10px] text-amber-600 dark:text-amber-400">Draft notation: pending review by a trained musician.</p>
          )}

          {/* Cards */}
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {shown.map(r => {
              const refs = referenceSongs(r, songIndex, { exclude: songTitle });
              const sibling = r.grammar.siblings.map(id => raagas.find(x => x.id === id)).find(s => s && shownIds.has(s.id));
              const isPlaying = (what: "scale" | "pakad") => playing?.raagaId === r.id && playing.what === what;
              return (
                <div key={r.id} className="rounded-lg border border-border/60 p-2.5 space-y-1.5" data-testid={`compare-${r.id}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{r.name} <span className="font-normal text-muted-foreground">{r.hindiName}</span></p>
                      <p className="text-[10px] text-muted-foreground">{[r.time, r.mood].filter(Boolean).join(" · ")}</p>
                    </div>
                    <button onClick={() => finish(r.id)}
                      className="text-[10px] font-semibold px-2 py-1 rounded bg-violet-600 text-white hover:bg-violet-700 shrink-0">
                      Sounds like this one
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["scale", "pakad"] as const).map(what => (
                      <button key={what} onClick={() => play(r, what)} disabled={!audioOk}
                        className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] disabled:opacity-40 ${
                          isPlaying(what) ? "border-violet-500 text-violet-600 bg-violet-500/10" : "border-border hover:border-violet-400"}`}>
                        {isPlaying(what) ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        {what === "scale" ? "Scale" : "Pakad"}
                      </button>
                    ))}
                    <span className="text-[10px] text-muted-foreground self-center font-mono truncate">
                      {r.grammar.aarohan.join(" ")}
                    </span>
                  </div>
                  {sibling && (
                    <p className="text-[10px] text-muted-foreground">
                      Similar scale to {sibling.name}. Listen for the pakad: <span className="font-mono">{r.grammar.pakad[0]}</span>
                    </p>
                  )}
                  {refs.length > 0 && (
                    <div className="text-[11px] space-y-1">
                      <p className="text-[10px] text-muted-foreground/70">Songs in this raaga:</p>
                      {refs.map(s => (
                        <div key={s.title}>
                          <div className="flex items-center gap-1.5">
                            {s.youtubeId ? (
                              <button onClick={() => setOpenVideo(openVideo === s.youtubeId ? null : s.youtubeId!)}
                                className="flex items-center gap-1 text-violet-600 hover:underline text-left">
                                <Play className="w-3 h-3 shrink-0" /> {s.title}
                              </button>
                            ) : (
                              <a href={s.searchUrl} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-1 text-violet-600 hover:underline">
                                <ExternalLink className="w-3 h-3 shrink-0" /> {s.title}
                              </a>
                            )}
                            {s.movie && <span className="text-muted-foreground truncate">· {s.movie}</span>}
                          </div>
                          {s.youtubeId && openVideo === s.youtubeId && (
                            <div className="mt-1 aspect-video w-full rounded overflow-hidden">
                              <iframe src={`https://www.youtube.com/embed/${s.youtubeId}`} title={s.title} className="w-full h-full"
                                allow="encrypted-media; picture-in-picture" allowFullScreen />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 pt-1">
            <button onClick={() => finish(null)}
              className="flex-1 py-2 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground">
              Not sure, keep it unknown
            </button>
          </div>
        </div>
      )}
      {step === "sargam" && (
        <div className="space-y-2" data-testid="sargam-step">
          <textarea value={sargam} onChange={e => setSargam(e.target.value)} rows={2} aria-label="Sargam"
            placeholder="e.g. .N R G M D N S' or Ni Re Ga MA Dha Ni Sa'"
            className="w-full px-2 py-1.5 rounded border border-border bg-background text-xs font-mono" />
          <p className="text-[10px] text-muted-foreground">
            Lowercase = komal (re, ga, dha, ni), MA or M = tivra Ma. Dot before = lower octave, ' after = upper. At least {MIN_NOTES} notes.
          </p>
          {parsed.unrecognised.length > 0 && (
            <p className="text-[11px] text-rose-500">Didn't understand: {parsed.unrecognised.join(", ")}</p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <button onClick={() => setStep("narrow")} className="text-violet-600 hover:underline">Back</button>
          </div>
          {!GRAMMAR_REVIEWED && sargamResult && (
            <p className="text-[10px] text-amber-600 dark:text-amber-400">Draft notation: suggestions may change after musician review.</p>
          )}
          {sargamResult?.tooShort === false && (
            <div className="space-y-2">
              {sargamResult.top.map((m, i) => {
                const r = raagas.find(x => x.id === m.raagaId)!;
                const twin = sargamResult.sameScale.find(s => s.raagaId === m.raagaId || s.sameAs === m.raagaId);
                const other = twin && raagas.find(x => x.id === (twin.raagaId === m.raagaId ? twin.sameAs : twin.raagaId));
                return (
                  <div key={m.raagaId} className="rounded-lg border border-border/60 p-2.5 space-y-1.5" data-testid={`sargam-${m.raagaId}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold">
                        {i < 3 ? `${i + 1}. ` : ""}{r.name} <span className="font-normal text-muted-foreground">{Math.round(m.score * 100)}% fit</span>
                      </p>
                      <button onClick={() => finish(r.id)}
                        className="text-[10px] font-semibold px-2 py-1 rounded bg-violet-600 text-white hover:bg-violet-700 shrink-0">
                        Sounds like this one
                      </button>
                    </div>
                    <ul className="text-[11px] text-muted-foreground list-disc pl-4">
                      {m.why.map(w => <li key={w}>{w}</li>)}
                    </ul>
                    {other && (
                      <p className="text-[10px] text-muted-foreground">
                        Same notes as {other.name}. Listen for {r.name}'s pakad: <span className="font-mono">{r.grammar.pakad[0]}</span>
                      </p>
                    )}
                    {playButtons(r)}
                  </div>
                );
              })}
            </div>
          )}
          <button onClick={() => finish(null)}
            className="w-full py-2 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground">
            Not sure, keep it unknown
          </button>
        </div>
      )}
    </div>
  );
}
