import { useState, useRef, useEffect, useMemo } from "react";
import { CURATED_SONGS, SOURCES } from "@/data/songIndex";
import { motion } from "framer-motion";
import { ArrowLeft, Music, Search, Play, BookOpen, ChevronDown, ChevronUp, Plus, Loader2, RefreshCw, Shield, Sparkles, ListMusic, ExternalLink } from "lucide-react";
import { db } from "@/lib/supabase";
import { adminCall, adminLogin, adminLogout } from "@/lib/adminApi";
import { votesFor, type JudgmentRecord } from "@/lib/judgmentVotes";
import { DEMO_RAAGAS, UNKNOWN_RAAGA_ID, type Song, type RaagaWithGrammar as Raaga } from "@/data/raagas";
import { GRAMMAR_REVIEWED } from "@/data/grammar";
import { lookupRaagaByTitle, aiLookupRaaga, searchSongs, matchVideoTitle, singerFromChannel, type IndexedSong, type RaagaSuggestion } from "@/lib/titleLookup";
import { getRelatedSongs } from "@/lib/relatedSongs";
import IdentifyStepper, { type IdentifyResult } from "@/components/IdentifyStepper";
import { saveJudgment, toJudgmentRow } from "@/lib/judgments";

const PORTFOLIO_URL = (import.meta.env.VITE_PORTFOLIO_URL as string) || "https://preetibuilds-33d6f6da.vercel.app/#projects";

const YT_API_KEY = import.meta.env.VITE_YT_API_KEY as string;

interface YtResult {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const GENRE_COLORS: Record<string, string> = {
  "Hindustani Classical": "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  "Film": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
};

const TIME_ORDER = ["Pre-dawn", "Dawn", "Morning", "Late Morning", "Afternoon", "Late Afternoon", "Dusk", "Evening", "Night", "Late Night", "Any time"];

// ── Song row ──────────────────────────────────────────────────────────────────
function SongRow({
  song,
  selectedId,
  onSelect,
  raagaId,
  raagas,
  extraSongs,
}: {
  song: Song;
  selectedId?: string;
  onSelect: (videoId: string) => void;
  raagaId: string;
  raagas: Raaga[];
  extraSongs: Record<string, Song[]>;
}) {
  const [showRelated, setShowRelated] = useState(false);
  const [relatedPlaying, setRelatedPlaying] = useState<string | null>(null);
  const related = useMemo(
    () => (showRelated ? getRelatedSongs(song, raagaId, raagas, extraSongs) : []),
    [showRelated, song, raagaId, raagas, extraSongs],
  );
  const [showLyrics, setShowLyrics] = useState(false);
  const [results, setResults] = useState<YtResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);

  const activeId = selectedId || song.youtubeId;

  async function findOnYouTube() {
    setSearching(true);
    setShowResults(true);
    setShowEmbed(false);
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(song.youtubeQuery)}&type=video&maxResults=4&key=${YT_API_KEY}`
      );
      const data = await res.json();
      const items: YtResult[] = (data.items || []).map((item: any) => ({
        videoId: item.id.videoId,
        title: item.snippet.title,
        channel: item.snippet.channelTitle,
        thumbnail: item.snippet.thumbnails.default.url,
      }));
      setResults(items);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  function pickVideo(videoId: string) {
    onSelect(videoId);
    setShowResults(false);
    setShowEmbed(true);
  }

  return (
    <div className="space-y-2 pt-2 first:pt-0 border-t border-border/30 first:border-0">
      {/* Meta row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-sm truncate">{song.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {song.singer}{song.movie ? ` · ${song.movie}` : ""} · {song.composer}
          </p>
          <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${GENRE_COLORS[song.genre]}`}>
            {song.genre}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Play / Find button */}
          {activeId ? (
            <>
              <button
                onClick={() => { setShowEmbed(!showEmbed); setShowResults(false); }}
                title={showEmbed ? "Close player" : "Play inline"}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${showEmbed ? "bg-violet-200 dark:bg-violet-800 text-violet-700 dark:text-violet-300" : "bg-violet-600 hover:bg-violet-700 text-white"}`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
              <button
                onClick={findOnYouTube}
                title="Find different version"
                className="w-7 h-7 rounded-full border border-border hover:border-violet-400 flex items-center justify-center transition-colors text-muted-foreground hover:text-violet-600"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            </>
          ) : (
            <button
              onClick={findOnYouTube}
              title="Find on YouTube"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-semibold transition-colors"
            >
              {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3 fill-white" />}
              {searching ? "Searching…" : "Find & Play"}
            </button>
          )}
        </div>
      </div>

      {/* YouTube search results picker */}
      {showResults && (
        <div className="rounded-lg border border-border/60 bg-muted/20 p-2 space-y-1.5">
          <p className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide px-1">
            {searching ? "Searching YouTube…" : `${results.length} results — pick a version`}
          </p>
          {searching && (
            <div className="flex items-center gap-2 px-1 py-2">
              <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
              <span className="text-xs text-muted-foreground">Fetching from YouTube…</span>
            </div>
          )}
          {!searching && results.map(r => (
            <button
              key={r.videoId}
              onClick={() => pickVideo(r.videoId)}
              className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-violet-500/10 transition-colors text-left group"
            >
              <img src={r.thumbnail} alt={r.title} className="w-16 h-10 rounded object-cover shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium leading-tight line-clamp-2 group-hover:text-violet-600 transition-colors">{r.title}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{r.channel}</p>
              </div>
            </button>
          ))}
          {!searching && results.length === 0 && (
            <p className="text-xs text-muted-foreground px-1 py-1">No results found.</p>
          )}
        </div>
      )}

      {/* Inline YouTube embed */}
      {activeId && showEmbed && (
        <div className="rounded-lg overflow-hidden border border-border/50">
          <iframe
            src={`https://www.youtube.com/embed/${activeId}?autoplay=1`}
            className="w-full"
            height="140"
            allow="autoplay; encrypted-media"
            allowFullScreen
            title={song.title}
          />
        </div>
      )}

      {/* Related songs ("Up next") — from our raaga graph */}
      <div>
        <button
          onClick={() => { setShowRelated(v => !v); setRelatedPlaying(null); }}
          className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-600 hover:text-violet-700 transition-colors"
        >
          <ListMusic className="w-3 h-3" /> Related songs {showRelated ? "▲" : "▼"}
        </button>
        {showRelated && (
          <div className="mt-1.5 space-y-1" data-testid="related-strip">
            {related.length === 0 && <p className="text-[11px] text-muted-foreground">No related songs yet.</p>}
            {related.map(r => (
              <div key={r.song.id} className="rounded-lg border border-border/40 p-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{r.song.title}</p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {r.song.singer} · <span className={r.reason === "sibling" ? "text-amber-600" : "text-violet-500"}>{r.label}</span>
                    </p>
                  </div>
                  {r.song.youtubeId ? (
                    <button
                      onClick={() => setRelatedPlaying(relatedPlaying === r.song.id ? null : r.song.id)}
                      title="Play"
                      className="w-7 h-7 rounded-full bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center shrink-0"
                    >
                      <Play className="w-3 h-3 fill-current" />
                    </button>
                  ) : (
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(r.song.youtubeQuery)}`}
                      target="_blank" rel="noopener noreferrer" title="Search on YouTube"
                      className="w-7 h-7 rounded-full border border-border hover:border-violet-400 text-muted-foreground hover:text-violet-600 flex items-center justify-center shrink-0"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {relatedPlaying === r.song.id && r.song.youtubeId && (
                  <iframe
                    src={`https://www.youtube.com/embed/${r.song.youtubeId}?autoplay=1`}
                    className="w-full mt-2 rounded" height="120"
                    allow="autoplay; encrypted-media" allowFullScreen title={r.song.title}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lyrics */}
      <div className="rounded-lg bg-muted/30 border border-border/40 p-2">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowLyrics(!showLyrics)}
            className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hover:text-foreground transition-colors"
          >
            <BookOpen className="w-3 h-3" />
            Lyrics {showLyrics ? "▲" : "▼"}
          </button>
          {!song.lyrics && (
            <button
              className="text-[10px] text-violet-400 font-semibold cursor-not-allowed opacity-60"
              title="AI lyrics generation — coming soon"
              disabled
            >
              Generate with AI (coming soon)
            </button>
          )}
        </div>
        {showLyrics && (
          <p className="text-xs text-muted-foreground italic mt-1.5">
            {song.lyrics || "Lyrics not yet added. Click Generate to create with AI."}
          </p>
        )}
      </div>
    </div>
  );
}

/** Stored when the visitor doesn't know the singer (singer column is NOT NULL). */
export const UNKNOWN_SINGER = "Unknown singer";

// ── Flatten all songs from DEMO_RAAGAS for autosuggest ────────────────────────
const ALL_KNOWN_SONGS: Array<{ song: Song; raagaId: string; raagaName: string }> =
  DEMO_RAAGAS.flatMap(r => r.songs.map(s => ({ song: s, raagaId: r.id, raagaName: r.name })));

/** song→raaga index for title lookup: built-in library + admin-approved songs. */
export function buildSongIndex(extraSongs: Record<string, Song[]>): IndexedSong[] {
  return [
    ...ALL_KNOWN_SONGS.map(({ song, raagaId }) => ({ title: song.title, movie: song.movie, singer: song.singer, composer: song.composer, genre: song.genre, raagaId, source: "library" as const })),
    ...Object.entries(extraSongs).flatMap(([raagaId, songs]) =>
      songs.map(s => ({
        title: s.title, movie: s.movie,
        singer: s.singer === UNKNOWN_SINGER ? undefined : s.singer,
        composer: s.composer || undefined, genre: s.genre, raagaId, source: "approved" as const,
      }))),
    ...CURATED_SONGS.map(c => ({ title: c.title, movie: c.movie, composer: c.composer, genre: "Film" as const, raagaId: c.raagaId, source: "curated" as const, sourceUrl: SOURCES[c.sourceKey].url })),
  ];
}

const SOURCE_LABEL: Record<RaagaSuggestion["source"], string> = {
  library: "from the library",
  approved: "from approved songs",
  curated: "from a public song list",
  ai: "AI guess · unverified",
};

// ── Add Song Form (inline per raaga, or in modal with raaga picker) ───────────
function AddSongForm({
  raagas,
  defaultRaagaId,
  songIndex,
  onAdd,
  onCancel,
}: {
  raagas: Raaga[];
  defaultRaagaId?: string;
  songIndex: IndexedSong[];
  onAdd: (raaagaId: string, song: Song) => void;
  onCancel: () => void;
}) {
  const [raaagaId, setRaaagaId] = useState(defaultRaagaId || "");
  const [title, setTitle] = useState("");
  const [singer, setSinger] = useState("");
  const [movie, setMovie] = useState("");
  const [composer, setComposer] = useState("");
  const [genre, setGenre] = useState<"Film" | "Hindustani Classical">("Film");
  const [ytResults, setYtResults] = useState<YtResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [pickedVideo, setPickedVideo] = useState<YtResult | null>(null);
  const [suggestions, setSuggestions] = useState<IndexedSong[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeSuggest, setActiveSuggest] = useState<"singer"|"movie"|"composer"|null>(null);
  const ytDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPickedRef = useRef(false); // suppress auto-search once a video is picked
  const [aiSuggestion, setAiSuggestion] = useState<RaagaSuggestion | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showIdentify, setShowIdentify] = useState<false | "narrow" | "sargam">(false);
  const [aiTried, setAiTried] = useState(false);
  const [judgment, setJudgment] = useState<IdentifyResult | null>(null);

  function handleIdentified(r: IdentifyResult) {
    setJudgment(r);
    setRaaagaId(r.raagaId ?? UNKNOWN_RAAGA_ID);
    setShowIdentify(false);
  }

  // Layer 1 (title lookup). Suggests only; never overrides a raaga the user picked.
  const raagaSuggestions = useMemo(() => {
    const local = lookupRaagaByTitle(title, songIndex);
    if (!local.length && movie.trim()) return lookupRaagaByTitle(`${title} ${movie}`, songIndex);
    return local;
  }, [title, movie, songIndex]);
  const shownSuggestions = raagaSuggestions.length ? raagaSuggestions : aiSuggestion ? [aiSuggestion] : [];
  useEffect(() => { setAiSuggestion(null); setAiTried(false); }, [title, movie]);

  async function askAi() {
    setAiLoading(true);
    setAiSuggestion(await aiLookupRaaga(title, movie || undefined, raagas.map(r => r.id)));
    setAiLoading(false);
    setAiTried(true);
  }

  // ── Field-level suggestion helper ────────────────────────────────────────
  function makeSuggest(field: "singer" | "movie" | "composer") {
    return (val: string) => {
      if (val.length < 2) return [];
      const q = val.toLowerCase();
      return [...new Set(
        ALL_KNOWN_SONGS
          .map(({ song }) => (field === "singer" ? song.singer : field === "movie" ? (song.movie || "") : song.composer))
          .filter(v => v && v.toLowerCase().includes(q))
      )].slice(0, 5);
    };
  }
  const singerSuggestions = singer.length >= 2 ? makeSuggest("singer")(singer) : [];
  const movieSuggestions  = movie.length  >= 2 ? makeSuggest("movie")(movie)   : [];
  const composerSuggestions = composer.length >= 2 ? makeSuggest("composer")(composer) : [];

  async function runYTSearch(q: string) {
    if (!q.trim()) return;
    setSearching(true);
    setYtResults([]);
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(q)}&type=video&maxResults=4&key=${YT_API_KEY}`
      );
      const data = await res.json();
      setYtResults((data.items || []).map((item: any) => ({
        videoId: item.id.videoId,
        title: item.snippet.title,
        channel: item.snippet.channelTitle,
        thumbnail: item.snippet.thumbnails.default.url,
      })));
    } catch {
      setYtResults([]);
    } finally {
      setSearching(false);
    }
  }

  function handleTitleChange(val: string) {
    setTitle(val);
    // Autosuggest over library + approved + curated songs (title, movie or singer)
    if (val.length >= 2) {
      const matches = searchSongs(val, songIndex);
      setSuggestions(matches);
      setShowSuggestions(matches.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
    // Debounced YouTube auto-search — suppressed once user has picked a video
    if (!hasPickedRef.current) {
      if (ytDebounce.current) clearTimeout(ytDebounce.current);
      if (val.length >= 3) {
        ytDebounce.current = setTimeout(() => runYTSearch(val), 600);
      } else {
        setYtResults([]);
      }
    }
  }

  /** Fill whatever the known record has; never blank out what the visitor already typed. */
  function fillFrom(s: IndexedSong, opts: { overwriteRaaga: boolean }) {
    if (s.singer) setSinger(s.singer);
    if (s.movie) setMovie(s.movie);
    if (s.composer) setComposer(s.composer);
    if (s.genre) setGenre(s.genre);
    if (!defaultRaagaId && opts.overwriteRaaga) setRaaagaId(s.raagaId);
  }

  function pickSuggestion(item: IndexedSong) {
    setTitle(item.title);
    fillFrom(item, { overwriteRaaga: true });
    setShowSuggestions(false);
    setYtResults([]);
    if (ytDebounce.current) clearTimeout(ytDebounce.current);
    // Auto-search YouTube for the picked song
    runYTSearch([item.title, item.singer, item.movie].filter(Boolean).join(" "));
  }

  function pickResult(r: YtResult) {
    setPickedVideo(r);
    hasPickedRef.current = true;
    setYtResults([]);
    const match = matchVideoTitle(r.title, songIndex);
    if (match) {
      // Known song: clean title from our record, not the noisy video title
      setTitle(match.title);
      fillFrom(match, { overwriteRaaga: !raaagaId });
    } else {
      // Unknown song: keep the video title; singer only from "<Artist> - Topic" channels (others are usually labels)
      setTitle(r.title);
      const hint = singerFromChannel(r.channel);
      if (hint && !singer.trim()) setSinger(hint);
    }
  }

  async function handleAdd() {
    if (!raaagaId || !title) return;
    // Singer is optional; the table column is NOT NULL, so blank is stored as UNKNOWN_SINGER.
    const singerValue = singer.trim() || UNKNOWN_SINGER;
    setSubmitting(true);
    const song: Song = {
      id: `${raaagaId}-extra-${Date.now()}`,
      title,
      singer: singerValue,
      movie: movie || undefined,
      composer,
      genre,
      youtubeId: pickedVideo?.videoId,
      youtubeQuery: [title, singer.trim(), movie].filter(Boolean).join(" "),
    };
    // Save to Supabase as pending (admin review)
    setSubmitError(null);
    const { error: insertError } = await db.from("melodic_song_requests").insert({
      raaga_id: raaagaId,
      title,
      singer: singerValue,
      movie: movie || null,
      composer,
      genre,
      youtube_id: pickedVideo?.videoId || null,
      youtube_query: song.youtubeQuery,
      status: "pending",
    });
    if (insertError) {
      setSubmitting(false);
      setSubmitError("Couldn't save the song. Please try again.");
      return;
    }
    if (judgment) {
      void saveJudgment(toJudgmentRow(judgment, { title, movie, submittedRaagaId: raaagaId }));
    }
    // Also show locally immediately for the submitter (unless raaga unknown)
    if (raaagaId !== UNKNOWN_RAAGA_ID) onAdd(raaagaId, song);
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => { onCancel(); }, 2500);
  }

  const canAdd = raaagaId && title.trim();

  if (submitted) {
    return (
      <div className="border border-violet-400/40 rounded-xl bg-violet-500/5 p-4 text-center py-8">
        <p className="text-sm font-semibold text-violet-600">Song submitted!</p>
        <p className="text-xs text-muted-foreground mt-1">
          {raaagaId === UNKNOWN_RAAGA_ID
            ? "Thanks! Admin will identify the raaga and publish it."
            : "It's visible on your screen now. Admin will review for everyone."}
        </p>
      </div>
    );
  }

  return (
    <div className="border border-violet-400/40 rounded-xl bg-violet-500/5 p-4 space-y-3">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold text-violet-600 dark:text-violet-400">Add new / alternate version</p>
        <span className="text-[10px] text-muted-foreground/60 italic max-w-[180px] text-right leading-tight">
          Autofilled fields are suggestions — please verify before adding
        </span>
      </div>

      {/* Raaga picker — only shown in global modal mode */}
      {!defaultRaagaId && (
        <div>
          <label className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide block mb-1">Raaga *</label>
          <select
            value={raaagaId}
            onChange={e => setRaaagaId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-violet-400"
          >
            <option value="">Select raaga…</option>
            <option value={UNKNOWN_RAAGA_ID}>I don't know the raaga</option>
            {raagas.map(r => <option key={r.id} value={r.id}>{r.name} ({r.hindiName})</option>)}
          </select>
          {raaagaId === UNKNOWN_RAAGA_ID && !showIdentify && (
            <p className="text-[10px] text-muted-foreground mt-1">No problem. Admin will identify it before it goes live.</p>
          )}
          {judgment?.raagaId && judgment.raagaId === raaagaId && (
            <p className="text-[10px] text-violet-600 mt-1">Picked by listening. Admin confirms before it goes live.</p>
          )}
          {(!raaagaId || raaagaId === UNKNOWN_RAAGA_ID) && !showIdentify && (
            <button onClick={() => setShowIdentify("narrow")}
              className="mt-1.5 text-[11px] font-semibold text-violet-600 hover:text-violet-700 underline-offset-2 hover:underline">
              Help me find the raaga (listen and compare)
            </button>
          )}
          {showIdentify && (
            <div className="mt-2">
              <IdentifyStepper raagas={raagas} songIndex={songIndex} songTitle={title} initialStep={showIdentify || "narrow"}
                onPick={handleIdentified} onClose={() => setShowIdentify(false)} />
            </div>
          )}
        </div>
      )}

      {/* Song title — autosuggest + auto YouTube trigger */}
      <div className="relative">
        <label className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide block mb-1">
          Song title *
        </label>
        <input
          value={title}
          onChange={e => handleTitleChange(e.target.value)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder="Start typing — YouTube loads automatically…"
          className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-violet-400"
        />
        {showSuggestions && (
          <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-background border border-violet-400/40 rounded-lg shadow-lg overflow-hidden">
            {suggestions.map(sg => (
              <button
                key={`${sg.source}-${sg.title}-${sg.movie ?? ""}`}
                onMouseDown={() => pickSuggestion(sg)}
                className="w-full text-left px-3 py-2 hover:bg-violet-500/10 transition-colors border-b border-border/30 last:border-0"
              >
                <p className="text-xs font-medium text-foreground">{sg.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {[sg.singer, sg.movie].filter(Boolean).join(" · ")}{sg.singer || sg.movie ? " · " : ""}
                  <span className="text-violet-500">{raagas.find(x => x.id === sg.raagaId)?.name ?? sg.raagaId}</span>
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* YouTube search — always visible, directly below title */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => runYTSearch([title, singer, movie].filter(Boolean).join(" ") || title)}
            disabled={!title.trim() && !singer.trim()}
            className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:text-violet-700 disabled:opacity-40 transition-colors"
          >
            {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
            {searching ? "Searching YouTube…" : "Search YouTube for this song"}
          </button>
          {pickedVideo && (
            <span className="text-[10px] text-violet-500 truncate max-w-[140px]">✓ {pickedVideo.title}</span>
          )}
        </div>

        {/* YouTube results */}
        {ytResults.length > 0 && (
          <div className="space-y-1">
            <p className="text-[10px] text-muted-foreground/60 font-mono uppercase tracking-wide">Pick a version</p>
            {ytResults.map(r => (
              <button key={r.videoId} onClick={() => pickResult(r)}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-violet-500/10 transition-colors text-left group border border-border/40">
                <img src={r.thumbnail} alt={r.title} className="w-14 h-9 rounded object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium line-clamp-1 group-hover:text-violet-600 transition-colors">{r.title}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{r.channel}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Picked video — stays visible, can swap */}
        {pickedVideo && ytResults.length === 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-500/10 border border-violet-400/30">
            <Play className="w-3 h-3 text-violet-600 fill-violet-600 shrink-0" />
            <p className="text-xs text-violet-600 dark:text-violet-400 truncate flex-1">{pickedVideo.title}</p>
            <button onClick={() => { setPickedVideo(null); hasPickedRef.current = false; runYTSearch(title); }} className="text-[10px] text-muted-foreground hover:text-rose-500 shrink-0">change</button>
          </div>
        )}
      </div>

      {/* Raaga suggestion (title lookup) — only in "any raaga" mode */}
      {!defaultRaagaId && title.trim().length >= 3 && (
        <div className="rounded-lg border border-violet-400/30 bg-background p-2 space-y-1.5" data-testid="raaga-suggestions">
          <p className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground/70 uppercase tracking-wide">
            <Sparkles className="w-3 h-3 text-violet-500" /> Raaga suggestion
          </p>
          {shownSuggestions.map(sg => {
            const r = raagas.find(x => x.id === sg.raagaId);
            if (!r) return null;
            return (
              <div key={sg.raagaId} className="flex items-center justify-between gap-2">
                <p className="text-xs min-w-0">
                  <span className="font-semibold">{r.name}</span>{" "}
                  <span className="text-muted-foreground">
                    · {Math.round(sg.confidence * 100)}% · {SOURCE_LABEL[sg.source]}
                    {sg.source !== "ai" && normalizeForDisplay(sg.matchedTitle, title) ? ` (“${sg.matchedTitle}”)` : ""}
                    {sg.sourceUrl && (
                      <> · <a href={sg.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">source</a></>
                    )}
                  </span>
                  {sg.reason && <span className="block text-[10px] text-muted-foreground/80">{sg.reason}</span>}
                </p>
                <button
                  onClick={() => setRaaagaId(sg.raagaId)}
                  disabled={raaagaId === sg.raagaId}
                  className="text-[10px] font-semibold px-2 py-1 rounded bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-40 shrink-0"
                >
                  {raaagaId === sg.raagaId ? "Selected" : "Use"}
                </button>
              </div>
            );
          })}
          {shownSuggestions.length === 0 && (
            <div className="space-y-1.5" data-testid="lookup-miss">
              <p className="text-[11px] text-muted-foreground">Not in our list yet. Find it another way:</p>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => setShowIdentify("narrow")}
                  className="text-[10px] font-semibold px-2 py-1 rounded bg-violet-600 text-white hover:bg-violet-700">
                  Find by ear (listen and compare)
                </button>
                <button onClick={() => setShowIdentify("sargam")}
                  className="text-[10px] font-semibold px-2 py-1 rounded border border-violet-400 text-violet-600 hover:bg-violet-500/10">
                  I know the notes
                </button>
                {!aiTried && (
                  <button onClick={askAi} disabled={aiLoading}
                    className="text-[10px] text-muted-foreground hover:text-violet-600 disabled:opacity-40 flex items-center gap-1">
                    {aiLoading && <Loader2 className="w-3 h-3 animate-spin" />} Ask AI (unverified)
                  </button>
                )}
              </div>
              {aiTried && !aiSuggestion && (
                <p className="text-[10px] text-muted-foreground">AI lookup isn't available right now. Use one of the options above, or submit with "I don't know the raaga".</p>
              )}
            </div>
          )}
          <p className="text-[10px] text-muted-foreground/60">Suggestions only. Admin confirms the raaga before it goes live.</p>
        </div>
      )}

      {/* Metadata fields — focus-based autosuggest (clears on click-away) */}
      <div className="grid grid-cols-2 gap-2">
        {/* Singer */}
        <div className="relative">
          <label className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide block mb-1">Singer (optional)</label>
          <input value={singer} onChange={e => setSinger(e.target.value)}
            onFocus={() => setActiveSuggest("singer")}
            onBlur={() => setTimeout(() => setActiveSuggest(null), 150)}
            placeholder="e.g. Lata Mangeshkar, or leave blank"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-violet-400" />
          {activeSuggest === "singer" && singerSuggestions.length > 0 && (
            <div className="absolute z-20 top-full left-0 right-0 mt-0.5 bg-background border border-violet-400/30 rounded-lg shadow-md overflow-hidden">
              {singerSuggestions.map(s => (
                <button key={s} onMouseDown={() => { setSinger(s); setActiveSuggest(null); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-violet-500/10 border-b border-border/20 last:border-0 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Movie */}
        <div className="relative">
          <label className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide block mb-1">Movie (optional)</label>
          <input value={movie} onChange={e => setMovie(e.target.value)}
            onFocus={() => setActiveSuggest("movie")}
            onBlur={() => setTimeout(() => setActiveSuggest(null), 150)}
            placeholder="e.g. Mughal-E-Azam"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-violet-400" />
          {activeSuggest === "movie" && movieSuggestions.filter(Boolean).length > 0 && (
            <div className="absolute z-20 top-full left-0 right-0 mt-0.5 bg-background border border-violet-400/30 rounded-lg shadow-md overflow-hidden">
              {movieSuggestions.filter(Boolean).map(s => (
                <button key={s} onMouseDown={() => { setMovie(s); setActiveSuggest(null); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-violet-500/10 border-b border-border/20 last:border-0 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="relative">
          <label className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide block mb-1">Composer</label>
          <input value={composer} onChange={e => setComposer(e.target.value)}
            onFocus={() => setActiveSuggest("composer")}
            onBlur={() => setTimeout(() => setActiveSuggest(null), 150)}
            placeholder="e.g. Naushad"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-violet-400" />
          {activeSuggest === "composer" && composerSuggestions.length > 0 && (
            <div className="absolute z-20 top-full left-0 right-0 mt-0.5 bg-background border border-violet-400/30 rounded-lg shadow-md overflow-hidden">
              {composerSuggestions.map(s => (
                <button key={s} onMouseDown={() => { setComposer(s); setActiveSuggest(null); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-violet-500/10 border-b border-border/20 last:border-0 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Genre */}
        <div>
          <label className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide block mb-1">Genre</label>
          <select value={genre} onChange={e => setGenre(e.target.value as any)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-violet-400">
            <option value="Film">Film</option>
            <option value="Hindustani Classical">Hindustani Classical</option>
          </select>
        </div>
      </div>

      {submitError && <p className="text-xs text-rose-500" role="alert">{submitError}</p>}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <button onClick={handleAdd} disabled={!canAdd || submitting}
          className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5">
          {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
          Add to {defaultRaagaId ? raagas.find(r => r.id === defaultRaagaId)?.name : (raaagaId === UNKNOWN_RAAGA_ID ? "review queue" : raaagaId ? raagas.find(r => r.id === raaagaId)?.name : "Raaga")}
        </button>
        <button onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground transition-colors">
          Cancel
        </button>
      </div>
    </div>
  );
}

interface SongRequest {
  id: string;
  raaga_id: string;
  title: string;
  singer: string;
  movie: string | null;
  composer: string | null;
  genre: string;
  youtube_id: string | null;
  status: string;
  created_at: string;
}

function AdminPanel({ raagas, onApprove, songIndex }: { raagas: Raaga[]; onApprove: (raaagaId: string, song: Song) => void; songIndex: IndexedSong[] }) {
  const [requests, setRequests] = useState<SongRequest[]>([]);
  const [editRaaga, setEditRaaga] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [judgments, setJudgments] = useState<JudgmentRecord[] | null>(null);
  const [votesError, setVotesError] = useState(false);

  // Pending queue + approve/reject go through api/admin.ts (owner cookie +
  // service-role key). Anon RLS only allows reading approved songs and
  // submitting new requests.
  function reportAdminError(error: "login-required" | "failed") {
    setAdminError(error === "login-required" ? "Session expired. Log in again." : "Action failed — try again.");
  }

  async function load() {
    setLoading(true);
    const result = await adminCall<SongRequest[]>({ action: "songs.pending" });
    if (result.ok) { setRequests(result.data); setAdminError(null); }
    else { setRequests([]); reportAdminError(result.error); }
    setLoading(false);
    // Community votes are advisory; a failure here never blocks moderation.
    const votes = await adminCall<JudgmentRecord[]>({ action: "judgments.recent" });
    setJudgments(votes.ok ? votes.data : []);
    setVotesError(!votes.ok);
  }

  useEffect(() => { load(); }, []);

  async function approve(req: SongRequest) {
    const raaagaId = editRaaga[req.id] || req.raaga_id;
    if (!raaagaId || raaagaId === UNKNOWN_RAAGA_ID) { setAdminError("Pick a raaga before approving."); return; }
    const result = await adminCall({ action: "songs.approve", id: req.id, raagaId: raaagaId });
    if (!result.ok) { reportAdminError(result.error); return; }
    const song: Song = {
      id: `${raaagaId}-db-${req.id.slice(0, 8)}`,
      title: req.title,
      singer: req.singer,
      movie: req.movie || undefined,
      composer: req.composer || "",
      genre: req.genre as Song["genre"],
      youtubeId: req.youtube_id || undefined,
      youtubeQuery: [req.title, req.singer, req.movie].filter(Boolean).join(" "),
    };
    onApprove(raaagaId, song);
    await load();
  }

  async function reject(id: string) {
    const result = await adminCall({ action: "songs.reject", id });
    if (!result.ok) { reportAdminError(result.error); return; }
    await load();
  }

  return (
    <div className="border border-amber-400/40 rounded-xl bg-amber-500/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" /> Admin · Song Requests
        </p>
        <button onClick={load} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
          ↻ Refresh
        </button>
      </div>
      {loading && <p className="text-xs text-muted-foreground">Loading…</p>}
      {adminError && <p className="text-xs text-rose-500">{adminError}</p>}
      {!loading && !adminError && requests.length === 0 && (
        <p className="text-xs text-muted-foreground">No pending requests.</p>
      )}
      {!loading && requests.map(req => (
        <div key={req.id} className="rounded-lg border border-border/60 bg-background p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{req.title}</p>
              <p className="text-[10px] text-muted-foreground">{req.singer}{req.movie ? ` · ${req.movie}` : ""}</p>
            </div>
            <span className="text-[10px] text-muted-foreground/50 shrink-0">{new Date(req.created_at).toLocaleDateString()}</span>
          </div>
          {(() => {
            const sg = lookupRaagaByTitle(req.title, songIndex)[0];
            const r = sg && raagas.find(x => x.id === sg.raagaId);
            return r ? (
              <p className="text-[10px] text-violet-600">Title lookup: {r.name} · {Math.round(sg.confidence * 100)}% · {SOURCE_LABEL[sg.source]}</p>
            ) : null;
          })()}
          {(() => {
            if (judgments === null && !votesError) return <p className="text-[10px] text-muted-foreground/60">Loading community votes…</p>;
            const v = votesFor({ title: req.title, movie: req.movie }, judgments ?? []);
            const nameOf = (id: string | null) => (id === null ? "Not sure" : raagas.find(x => x.id === id)?.name ?? id);
            if (votesError) return <p className="text-[10px] text-muted-foreground">Community votes unavailable.</p>;
            if (!v.total) return <p className="text-[10px] text-muted-foreground" data-testid={`votes-${req.id}`}>No community votes yet.</p>;
            return (
              <div className="text-[10px] space-y-1" data-testid={`votes-${req.id}`}>
                <p className="text-muted-foreground">
                  Community votes ({v.total}):{" "}
                  {v.counts.map((c, i) => (
                    <span key={String(c.raagaId)} title={Object.entries(c.byMethod).map(([m, n]) => `${m.replace("_", " ")}: ${n}`).join(", ")}>
                      {i ? " · " : ""}<span className={c.raagaId === v.leader ? "font-semibold text-violet-600" : ""}>{nameOf(c.raagaId)} {c.total}</span>
                    </span>
                  ))}
                </p>
                {v.leader && (editRaaga[req.id] ?? req.raaga_id) !== v.leader && (
                  <button onClick={() => setEditRaaga(prev => ({ ...prev, [req.id]: v.leader! }))}
                    className="text-violet-600 hover:underline">Use top vote ({nameOf(v.leader)})</button>
                )}
                <details>
                  <summary className="cursor-pointer text-muted-foreground/70">Latest judgments</summary>
                  <ul className="mt-1 space-y-0.5 text-muted-foreground">
                    {v.recent.map((j, i) => (
                      <li key={i}>
                        {new Date(j.created_at).toLocaleDateString()} · {j.identify_method.replace("_", " ")} · picked {nameOf(j.chosen_raaga_id)}
                        {j.submitted_raaga_id !== (j.chosen_raaga_id ?? "unknown") ? ` (submitted as ${nameOf(j.submitted_raaga_id === UNKNOWN_RAAGA_ID ? null : j.submitted_raaga_id)})` : ""}
                      </li>
                    ))}
                  </ul>
                </details>
                <p className="text-muted-foreground/60">Votes guide review only; approval stays with you.</p>
              </div>
            );
          })()}
          {/* Raaga edit */}
          <div>
            <label className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-wide block mb-1">Raaga</label>
            <select
              value={editRaaga[req.id] ?? req.raaga_id}
              onChange={e => setEditRaaga(prev => ({ ...prev, [req.id]: e.target.value }))}
              className="w-full px-2 py-1.5 rounded border border-border bg-background text-xs outline-none focus:border-violet-400"
            >
              <option value={UNKNOWN_RAAGA_ID}>Unknown — pick a raaga</option>
              {raagas.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={() => approve(req)}
              disabled={(editRaaga[req.id] ?? req.raaga_id) === UNKNOWN_RAAGA_ID}
              className="flex-1 disabled:opacity-40 disabled:cursor-not-allowed py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors">
              ✓ Approve
            </button>
            <button onClick={() => reject(req.id)}
              className="px-3 py-1.5 rounded border border-rose-300 text-rose-600 text-[11px] font-semibold hover:bg-rose-50 transition-colors">
              ✗ Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function normalizeForDisplay(matched: string, typed: string) {
  return matched.trim().toLowerCase() !== typed.trim().toLowerCase();
}

// ── Raaga grammar (thaat, aarohan/avarohan, vadi/samvadi, pakad) ─────────────
function GrammarPanel({ raaga, raagas }: { raaga: Raaga; raagas: Raaga[] }) {
  const g = raaga.grammar;
  const siblingNames = g.siblings.map(id => raagas.find(r => r.id === id)?.name).filter(Boolean);
  const row = "flex gap-2 text-[11px]";
  const k = "w-28 shrink-0 font-mono text-[10px] uppercase tracking-wide text-muted-foreground/60 pt-px";
  return (
    <div className="rounded-lg bg-violet-500/5 border border-violet-400/20 p-2.5 space-y-1" data-testid="grammar-panel">
      <div className={row}><span className={k}>Thaat</span><span>{g.thaat}</span></div>
      <div className={row}><span className={k}>Aarohan</span><span className="font-mono">{g.aarohan.join(" ")}</span></div>
      <div className={row}><span className={k}>Avarohan</span><span className="font-mono">{g.avarohan.join(" ")}</span></div>
      <div className={row}><span className={k}>Vadi · Samvadi</span><span className="font-mono">{g.vadi} · {g.samvadi}</span></div>
      <div className={row}><span className={k}>Pakad</span><span className="font-mono">{g.pakad.join(", ")}</span></div>
      {g.varjit.length > 0 && <div className={row}><span className={k}>Varjit</span><span className="font-mono">{g.varjit.join(" ")}</span></div>}
      {siblingNames.length > 0 && <div className={row}><span className={k}>Similar</span><span>{siblingNames.join(", ")}</span></div>}
      {!GRAMMAR_REVIEWED && <p className="text-[9px] text-muted-foreground/60 pt-0.5">Komal = lowercase, tivra = M. Draft, pending musician review.</p>}
    </div>
  );
}

// ── Raaga card ────────────────────────────────────────────────────────────────
function RaagaCard({
  raaga, index, selectedIds, onSelect, extraSongs, onAddSong, allRaagas, allExtraSongs, songIndex,
}: {
  raaga: Raaga;
  index: number;
  selectedIds: Record<string, string>;
  onSelect: (songId: string, videoId: string) => void;
  extraSongs: Song[];
  onAddSong: (raaagaId: string, song: Song) => void;
  allRaagas: Raaga[];
  allExtraSongs: Record<string, Song[]>;
  songIndex: IndexedSong[];
}) {
  const [open, setOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const allSongs = [...raaga.songs, ...extraSongs];

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowAddForm(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.03 }}
      className="border border-border/60 rounded-xl overflow-hidden bg-card"
    >
      {/* Header */}
      <button
        className="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-muted/30 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0">
            <Music className="w-4 h-4 text-violet-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm">{raaga.name}</span>
              <span className="text-xs text-muted-foreground font-serif">{raaga.hindiName}</span>
            </div>
            <div className="flex gap-2 mt-0.5 flex-wrap">
              {raaga.time && <span className="text-[10px] text-muted-foreground">{raaga.time}</span>}
              {raaga.season && <span className="text-[10px] text-muted-foreground/60">· {raaga.season}</span>}
              {raaga.mood && <span className="text-[10px] text-muted-foreground/50 truncate max-w-[130px]">· {raaga.mood}</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono text-muted-foreground/50">{allSongs.length}</span>
          {open ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
        </div>
      </button>

      {/* Expanded */}
      {open && (
        <div className="border-t border-border/50 px-4 py-3 space-y-3">
          {raaga.grammar && <GrammarPanel raaga={raaga} raagas={allRaagas} />}
          {allSongs.map(s => (
            <SongRow
              key={s.id}
              song={s}
              selectedId={selectedIds[s.id]}
              onSelect={(videoId) => onSelect(s.id, videoId)}
              raagaId={raaga.id}
              raagas={allRaagas}
              extraSongs={allExtraSongs}
            />
          ))}

          {showAddForm ? (
            <AddSongForm
              raagas={allRaagas}
              defaultRaagaId={raaga.id}
              songIndex={songIndex}
              onAdd={onAddSong}
              onCancel={() => setShowAddForm(false)}
            />
          ) : (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-violet-400 hover:text-violet-600 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add new or alternate version
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function MelodicFramework() {
  const [query, setQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState<Record<string, string>>({});
  const [extraSongs, setExtraSongs] = useState<Record<string, Song[]>>({});
  const [showGlobalAdd, setShowGlobalAdd] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    // Load approved songs from Supabase
    db.from("melodic_song_requests")
      .select("*")
      .eq("status", "approved")
      .then(({ data }) => {
        if (!data) return;
        const grouped: Record<string, Song[]> = {};
        for (const req of data as any[]) {
          if (!req.raaga_id || req.raaga_id === UNKNOWN_RAAGA_ID) continue;
          const song: Song = {
            id: `db-${req.id.slice(0, 8)}`,
            title: req.title,
            singer: req.singer,
            movie: req.movie || undefined,
            composer: req.composer || "",
            genre: req.genre as Song["genre"],
            youtubeId: req.youtube_id || undefined,
            youtubeQuery: [req.title, req.singer, req.movie].filter(Boolean).join(" "),
          };
          grouped[req.raaga_id] = [...(grouped[req.raaga_id] || []), song];
        }
        setExtraSongs(grouped);
      });
    // Resume an existing admin session (HttpOnly cookie) silently.
    adminCall({ action: "session" }).then(r => { if (r.ok) setAdminMode(true); });
  }, []);

  const songIndex = useMemo(() => buildSongIndex(extraSongs), [extraSongs]);

  function handleSelect(songId: string, videoId: string) {
    setSelectedIds(prev => ({ ...prev, [songId]: videoId }));
  }

  function handleAddSong(raaagaId: string, song: Song) {
    setExtraSongs(prev => ({
      ...prev,
      [raaagaId]: [...(prev[raaagaId] || []), song],
    }));
  }

  async function tryLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!password) return;
    setLoggingIn(true);
    const result = await adminLogin(password);
    setLoggingIn(false);
    setPassword("");
    if (result === "ok") { setAdminMode(true); setShowLogin(false); setLoginError(null); }
    else setLoginError(result === "wrong" ? "Wrong password." : "Login unavailable. Try again later.");
  }

  async function logout() {
    await adminLogout();
    setAdminMode(false);
  }

  const times = ["All", ...TIME_ORDER.filter(t => DEMO_RAAGAS.some(r => r.time === t))];

  const filtered = DEMO_RAAGAS.filter(r => {
    const matchesTime = timeFilter === "All" || r.time === timeFilter;
    const allSongs = [...r.songs, ...(extraSongs[r.id] || [])];
    const q = query.toLowerCase();
    const matchesQuery = !query ||
      r.name.toLowerCase().includes(q) ||
      r.hindiName.includes(query) ||
      r.mood?.toLowerCase().includes(q) ||
      r.time?.toLowerCase().includes(q) ||
      r.season?.toLowerCase().includes(q) ||
      r.grammar?.thaat.toLowerCase().includes(q) ||
      allSongs.some(s =>
        s.title.toLowerCase().includes(q) ||
        s.singer.toLowerCase().includes(q) ||
        s.movie?.toLowerCase().includes(q) ||
        s.composer.toLowerCase().includes(q)
      );
    return matchesTime && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/50 bg-background/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href={PORTFOLIO_URL} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Portfolio
          </a>
          <span className="text-xs text-muted-foreground font-mono">{DEMO_RAAGAS.length} raagas</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">

          {/* Title */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-5">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl">🎵</span>
              <div>
                <h1 className="text-2xl font-bold">Melodic Framework</h1>
                <p className="text-xs text-muted-foreground font-serif">(Raaga)</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
              Hindustani classical and film raagas: songs, scales, and related songs. Don't know a song's raaga? Add it anyway and we'll help find it.
            </p>
          </motion.div>

          {/* Admin panel (only when logged in) */}
          {adminMode && (
            <div className="mb-5 space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-[10px] font-mono text-amber-600 uppercase tracking-wide">Admin mode</p>
                <button onClick={logout} className="text-[10px] text-muted-foreground hover:text-foreground">✕ Log out</button>
              </div>
              <AdminPanel raagas={DEMO_RAAGAS} onApprove={handleAddSong} songIndex={songIndex} />
            </div>
          )}

          {/* Add Song — primary CTA */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-4">
            {showGlobalAdd ? (
              <div className="border border-violet-400/40 rounded-xl bg-violet-500/5 p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-semibold text-sm text-violet-700 dark:text-violet-300">Add a song to any raaga</p>
                  <button onClick={() => setShowGlobalAdd(false)} className="text-muted-foreground hover:text-foreground text-lg leading-none" aria-label="Close">✕</button>
                </div>
                <AddSongForm
                  raagas={DEMO_RAAGAS}
                  songIndex={songIndex}
                  onAdd={(id, song) => { handleAddSong(id, song); }}
                  onCancel={() => setShowGlobalAdd(false)}
                />
              </div>
            ) : (
              <button
                onClick={() => setShowGlobalAdd(true)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-violet-400/50 text-violet-600 hover:bg-violet-500/5 hover:border-violet-500 transition-colors font-semibold text-sm"
              >
                <Plus className="w-4 h-4" /> Add a song to any raaga
              </button>
            )}
          </motion.div>

          {/* Search + time filter (compact) */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mb-5 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/50" />
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Filter raagas, songs, thaat…"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-card text-xs outline-none focus:border-violet-400 transition-colors"
                />
              </div>
              {(query || timeFilter !== "All") && (
                <span className="text-xs text-muted-foreground">{filtered.length} raaga{filtered.length !== 1 ? "s" : ""}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {times.map(t => (
                <button
                  key={t}
                  onClick={() => setTimeFilter(t)}
                  className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors ${
                    timeFilter === t
                      ? "bg-violet-600 text-white border-violet-600"
                      : "border-border text-muted-foreground hover:border-violet-400 hover:text-violet-600"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Raaga grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.length ? (
              filtered.map((r, i) => (
                <RaagaCard
                  key={r.id}
                  raaga={r}
                  index={i}
                  selectedIds={selectedIds}
                  onSelect={handleSelect}
                  extraSongs={extraSongs[r.id] || []}
                  onAddSong={handleAddSong}
                  allRaagas={DEMO_RAAGAS}
                  allExtraSongs={extraSongs}
                  songIndex={songIndex}
                />
              ))
            ) : (
              <div className="col-span-2 text-center py-16 text-muted-foreground">
                <Music className="w-8 h-8 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No raagas match your search.</p>
              </div>
            )}
          </div>

          {/* Footer: single admin login entry */}
          <footer className="mt-12 pt-4 border-t border-border/40 flex items-center justify-between gap-3 text-[11px] text-muted-foreground/70">
            <span>© 2026 Preethi Raghuveeran · Melodic Framework</span>
            {!adminMode && (showLogin ? (
              <form onSubmit={tryLogin} className="flex gap-1.5 items-center">
                <input
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  type="password"
                  autoFocus
                  autoComplete="current-password"
                  placeholder="Admin password"
                  aria-label="Admin password"
                  className={`w-36 px-2 py-1 rounded border bg-transparent text-[11px] outline-none ${loginError ? "border-rose-400" : "border-border/60 focus:border-violet-400"}`}
                />
                <button type="submit" disabled={loggingIn} className="text-[11px] font-semibold text-violet-600 disabled:opacity-40">
                  {loggingIn ? "…" : "Log in"}
                </button>
                {loginError && <span className="text-rose-500" role="alert">{loginError}</span>}
              </form>
            ) : (
              <button onClick={() => setShowLogin(true)} className="flex items-center gap-1 hover:text-foreground">
                <Shield className="w-3 h-3" /> Admin
              </button>
            ))}
          </footer>
      </div>
    </div>
  );
}
