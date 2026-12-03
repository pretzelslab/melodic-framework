# Melodic Framework: Raaga Identification & Related Songs

Status: Phases 1 and 2 shipped (see "Phase status"). Originally item 10 ("Future enhancement") in the notes at the bottom of `supabase/melodic-songs.sql`; moved here from the preetibuilds repo with the app.

## Problem
Visitors who do not know a song's raaga could not add it. Most visitors are novices: they cannot type sargam or recognise a raaga by ear.

## Goal
Help anyone, novice or expert, find the raaga of a song they add, with an explained confidence score. Never publish an unverified raaga: admin approval stays the final gate. Also let visitors discover related songs.

## Already shipped (unblock)
- Add Song form has "I don't know the raaga". Song goes to the admin queue as `raaga_id = 'unknown'`.
- Admin must pick a raaga before approving; `api/admin.ts` rejects `unknown` on approve.

## Identification layers (run in this order)

### 1. Title lookup (Option C) — first try
- On song title / movie entry, look up a curated song→raaga index.
- Sources: own approved songs, public song-raaga lists (cite source per row), CompMusic / Saraga labels where licence allows.
- Fallback: AI lookup (Claude API) returning raaga + reasoning; always tagged `unverified`.
- Output: suggested raaga, source, confidence.

### 2. Listen and compare — novice friendly
- **Narrow first:** optional questions (time of day, mood, happy / sad, devotional / romantic) filter the 28 raagas to a shortlist.
- **Hear the scale:** play each shortlisted raaga's aarohan / avarohan in the browser (Web Audio, tanpura drone, adjustable Sa).
- **Hear reference songs:** 2 or 3 well-known songs per raaga (existing YouTube embeds).
- **Pick:** "Sounds like this one" sets the raaga; "Not sure" keeps it unknown.

### 3. Sargam entry (Option A) — for users who know notes
- Type the mukhda / opening phrase in swaras; matcher scores it (see Matching engine).

### 4. Audio clip (Option B) — later phase, best-effort only
- User uploads 10 to 60 s clip they own. Separate Python service: tonic detection, pitch (pYIN / CREPE), pitch-class histogram, phrase match.
- Shown as "estimate" only. No YouTube audio extraction (ToS).

### 5. Expert review — always last
- Admin sees all suggestions (layer, source, confidence, why) and makes the final call.

## Related songs ("Up next", like YouTube)
Under each song / player, show related songs, ranked:
1. Same raaga (other songs, classical and film versions).
2. Sibling raagas: same thaat or same note set (e.g. Bhupali ↔ Deshkar), labelled "similar scale, different feel".
3. Same time of day / mood.
4. Same singer or composer.
- Built from our own raaga graph, not YouTube's related feed (YouTube's related-videos API search parameter was retired).
- Optional autoplay "next in this raaga".

## Raaga grammar data
Extend `Raaga` with: `thaat`, `aarohan: string[]`, `avarohan: string[]`, `vadi`, `samvadi`, `pakad: string[]`, `varjit: string[]`, `siblings: string[]`.
- Notation: `S r R g G m M P d D n N` (lowercase = komal, `M` = tivra); `.S` lower octave, `S'` upper.
- All 28 raagas populated; reviewed by a trained musician.

## Matching engine (layers 3 and 4)
Score each raaga on:
- Swara set overlap; penalty for varjit notes.
- Ascending runs vs aarohan, descending runs vs avarohan.
- Pakad / characteristic phrase hits.
- Vadi / samvadi emphasis.
Output top 3 with confidence and a "why" (matched phrases, missing / extra notes). Same-scale raagas are both returned with the distinguishing phrase. Below threshold: "Uncertain / mishra".

## UI
- Add Song form: "Help me find the raaga" button opens a stepper: Title lookup → Listen and compare → Sargam (advanced). Top match prefills the picker; user can override.
- Admin panel: suggestion, layer, source, confidence beside submitted raaga.
- Song card / player: "Related songs" strip.

## Data (Supabase `melodic_song_requests`)
Add (phase 3): `identify_method text`, `input_swaras text`, `suggested_raaga_id text`, `confidence numeric`, `match_notes jsonb`.
Phase 2 adds a separate insert-only table, `melodic_judgments` (`supabase/melodic-judgments.sql`): one row per listen-and-compare pick (song, chosen raaga or "not sure", submitted raaga, shortlist, filters, raagas played, Sa). These human judgments are the dataset that compounds (see the design doc). `melodic_song_requests` is unchanged.

## Acceptance criteria
- Novice can add a song without knowing raaga (done).
- Title lookup returns a suggestion for at least 80% of a 50-song test list of popular raaga-based film songs.
- Listen-and-compare usable on mobile; scale playback under 1 s to start.
- Sargam matcher: top-1 at least 70%, top-3 at least 90% on a 30-song test set.
- Same-scale pairs return both with a distinguishing note.
- Related songs: at least 3 items for every raaga that has 2+ songs.
- No raaga goes live without admin approval.

## Phases
1. Grammar data (28 raagas) + title lookup + related songs (same raaga / siblings).
2. Listen and compare stepper + scale playback.
3. Sargam matcher + Supabase columns + admin display.
4. Audio clip service (optional).

## Phase status

### Phase 1 — done (Dec 2026)
- `src/data/grammar.ts`: thaat, aarohan, avarohan, vadi, samvadi, pakad, varjit, siblings for all 28 raagas. Shown in each raaga card. **Draft: `GRAMMAR_REVIEWED = false` until a trained musician signs off** (gharanas differ on e.g. Lalit, Pilu, Miyan Ki Malhar).
- `src/lib/titleLookup.ts`: fuzzy title→raaga over library + approved songs (romanisation folding, YouTube-title noise stripping). Add Song form shows suggestion, confidence and source with a "Use" button; never auto-overrides the user's pick. Admin queue shows the lookup result beside each request.
- `api/lookup-raaga.ts`: optional AI fallback ("Ask AI (unverified)"), off unless `ANTHROPIC_API_KEY` is set; confidence capped at 60% client-side.
- `src/lib/relatedSongs.ts`: related-songs strip (same raaga → siblings → same time → same artist), plays inline or opens YouTube search.
- Tests: `src/lib/*.test.ts`, `api/session.test.ts`, `src/pages/MelodicFramework.test.tsx`.

### Phase 1 — open items
- ~~The 80% title-lookup criterion can't be met with 28 library songs.~~ Curated index added (Dec 2026): `src/data/songIndex.ts`, 184 film songs across 24 raagas, each row tied to a source (currently Wikipedia's "List of film songs based on ragas", retrieved 2026-12-02). Lookup labels these "from a public song list" with a source link. Rows are not expert-verified; songs the source lists under two raagas were dropped. Gaps: Ahir Bhairav, Jogiya, Multani, Puriya, Kafi have no curated rows yet.
- 80% check: every curated title resolves to its own raaga (test). Still to measure: hit rate on real typed titles (spelling variants, partial titles) once approved songs accumulate.
- Library has 1 song per raaga, so related songs lean on siblings and time of day until more songs are approved.

### Phase 2 — done (Dec 2026)
- Add Song (any-raaga mode): "Help me find the raaga (listen and compare)" shows when no raaga is set or it is "I don't know". Opens `src/components/IdentifyStepper.tsx`:
  - **Narrow** (optional): time of day (6 buckets) and feel (5 tags) → `src/lib/shortlist.ts` ranks raagas, max 6; never empty (falls back to all). "Skip" compares all 28.
  - **Compare**: per raaga, ▶ Scale (aarohan, rest, avarohan) and ▶ Pakad (phrases with rests), aarohan notation, sibling hint with the pakad to listen for, up to 3 reference songs (`src/lib/referenceSongs.ts`: library first, then curated rows as YouTube search links, no API quota).
  - **Pick**: "Sounds like this one" prefills the raaga picker; "Not sure" sets it to unknown. Admin approval unchanged.
- Audio (`src/lib/swaraAudio.ts`, `src/lib/scalePlayer.ts`): plain Web Audio, no dependencies or audio files. Just intonation; Sa selectable C–B (octave 3), default C#; synthesised tanpura (first string Pa, or Ma / Ni when the raaga omits Pa); AudioContext created on first tap (mobile).
- "Draft notation" notice shows while `GRAMMAR_REVIEWED = false`.
- Judgments: saved on song submit (fire and forget; a failed save never blocks the submission) to `melodic_judgments`. **Run `supabase/melodic-judgments.sql` once**; until then saves fail silently (console warning only).
- Tests: `src/lib/{swaraAudio,shortlist,referenceSongs,judgments}.test.ts`, `src/components/IdentifyStepper.test.tsx`, page test for pick → judgment insert. Every raaga's aarohan, avarohan and pakad are checked to be valid notation.

### Phase 2 — open items
- Not yet measured: "scale playback under 1 s to start" on a real phone (expected: first tap creates the AudioContext, notes start 50 ms later).
- Judgments are written but not yet shown to admin; Phase 3 adds the admin view and aggregation.

### Phase 3 — built (Dec 2026, branch `phase-3-sargam`)
- Sargam entry: "I know the notes: type the sargam" in Help me find the raaga. Parser `src/lib/sargamParse.ts` (grammar notation or Sa/re/Ga/MA names; unreadable tokens are shown, not dropped). Matcher `src/lib/sargamMatch.ts` scores all 28 raagas: note fit 0.35, pakad phrase 0.30, up/down movement 0.20, vadi/samvadi 0.15. Shows top 3 with reasons; a same-scale twin (identical note set, e.g. Marwa/Puriya, Asavari/Jaunpuri/Darbari, Todi/Multani) is always shown with the pakad to listen for.
- A sargam pick is saved as a judgment with `identify_method = 'sargam'`; the typed notes go in `filters.sargam` (≤300 chars). No SQL change.
- Admin: each pending song shows community votes (by raaga, split by method on hover), the latest 5 judgments, and "Use top vote" to prefill the raaga. Votes never approve. API action `judgments.recent` (service role, newest 2000, fact columns only); matching by normalised title + movie in `src/lib/judgmentVotes.ts`.
- Eval: synthetic set (84 noisy melodies from the grammar) top-1 0.71, top-3 0.95. It is partly circular, so it only checks wiring and noise tolerance.

### Phase 3 — open items
- Real accuracy is unproven until `src/data/sargamTestSet.ts` (30 cited songs) is filled by ear; the eval then enforces top-1 ≥ 70%, top-3 ≥ 90%.
- Accuracy is capped by draft grammar (`GRAMMAR_REVIEWED = false`). Re-tune weights after the real set and the musician review.

## Landscape (Nov 2026)
- Lookup: Amazing Ragas app (song ↔ raaga, 2000+ songs), karnatik.com (Carnatic), Ragas in Film Songs wiki.
- Audio: Swarganga Raag Detector (beta), ChordNatic, RagaSense, Soham Raag Identifier.
- Research: CompMusic / Saraga datasets, DeepSRGM, E2ERaga.
- Gap we fill: one flow combining lookup, novice listen-and-compare, explained matching, expert review, and raaga-graph related songs.
