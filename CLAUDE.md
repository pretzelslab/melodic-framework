# Claude Code Instructions — melodic-framework

- Work on a feature branch per task. Pushing feature branches is allowed: Vercel builds a preview and GitHub Actions runs tests + build. Open a PR with the preview link.
- Never push to, merge into, or rebase `main` unless the user's message says "push" (or they merge the PR). Vercel auto-deploys `main`.
- Never run `supabase/*.sql`; the user runs it and the PR calls it out.
- Stage files by name; no `git add -A` / `git add .`.
- Interim commits carry `[skip ci]`; the final pre-push commit must not.
- No file deletions or renames without the user's approval.
- Never modify pretzelslab/preetibuilds-33d6f6da. Give the user a patch instead.
- Before presenting a change: `npm test` and `npm run build` green; remind the user to test locally.
- Regression checklist: raaga grid + filters, Add Song (any raaga, inline, "I don't know"), title suggestion, listen and compare (narrow, play scale/pakad with drone, pick, "Not sure"), sargam entry (type notes, top 3 + same-scale twin, pick), admin community votes + "Use top vote", related songs, admin login/approve/reject, mobile layout.
