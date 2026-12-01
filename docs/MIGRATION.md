# Migration from preetibuilds (Dec 2026)

## Moved
| From (preetibuilds) | To |
|---|---|
| `src/pages/MelodicFramework.tsx` | `src/pages/MelodicFramework.tsx` + `src/data/raagas.ts` |
| `api/admin.ts` (songs.* only) | `api/admin.ts` |
| `supabase/melodic-songs.sql` | `supabase/melodic-songs.sql` (unchanged) |
| `docs/melodic-raaga-identification.md` (patch branch) | `docs/melodic-raaga-identification.md` |
| `melodic-unknown-raaga.patch` edits | applied in `MelodicFramework.tsx` and `api/admin.ts` |

## Changed
- Admin: own password + `mf_admin` cookie instead of the portfolio master code / `pl_owner` cookie. One admin entry (fixes the duplicate PIN, note 9).
- Removed portfolio-only pieces: PageGate access codes + locked preview, watermark, visitor logging and counter, shared Comments widget.
- "Back to Research" → "Back to Portfolio" (`VITE_PORTFOLIO_URL`).
- Song submit now shows an error if the insert fails, instead of a false "submitted" (note 8).
- YouTube search no longer throws an unhandled error when the request fails.

## Portfolio follow-up (user applies; nothing here touches preetibuilds)
`preetibuilds-melodic-redirect.patch`: `/melodic-framework` redirects to the new URL and the tile links there. It deletes nothing. The old page, its test, and the `songs.*` admin actions stay until you choose to remove them.
