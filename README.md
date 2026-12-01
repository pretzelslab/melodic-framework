# Melodic Framework (Raaga)

Hindustani classical and film raagas: songs, raaga grammar (aarohan, avarohan, vadi, samvadi, pakad), title→raaga lookup, and related songs. Standalone Vite + React app, moved out of the [preetibuilds](https://github.com/pretzelslab/preetibuilds-33d6f6da) portfolio.

## Run
```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev        # UI only, http://localhost:8080
npm run dev:full   # UI + /api (needs Vercel CLI: npm i -g vercel)
npm test
npm run build
```

## Data
Reuses the portfolio's Supabase project and the existing `melodic_song_requests` table (no schema change). `supabase/melodic-songs.sql` is the original definition, kept for reference. `supabase/melodic-songs-lockdown.sql` is an optional RLS tightening; read it before running.

## Admin
Separate login: footer → Admin → password (`MELODIC_ADMIN_PASSWORD`). Sets an HttpOnly `mf_admin` cookie (12 h) signed with `MELODIC_SESSION_SECRET`. The portfolio master code does not work here, and this password does not work on the portfolio.

## Deploy (Vercel, own project)
1. Vercel → Add New → Project → import `pretzelslab/melodic-framework`. Framework: Vite.
2. Environment variables (Production + Preview): everything in `.env.example`. Copy the Supabase and YouTube values from the preetibuilds Vercel project; create new values for `MELODIC_ADMIN_PASSWORD` and `MELODIC_SESSION_SECRET` (e.g. `openssl rand -hex 32`).
3. Deploy. Commits with `[skip ci]` are skipped (`vercel.json` → `ignoreCommand`).
4. Optional: if the YouTube API key is restricted by HTTP referrer, add the new domain in Google Cloud Console.

## Docs
- `docs/melodic-raaga-identification.md` — spec, phases, phase-1 status.
- `docs/MIGRATION.md` — what moved, what changed, portfolio follow-up.
