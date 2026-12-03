# Claude Code Instructions — melodic-framework

- Never push unless the user's message says "push". Vercel auto-deploys on push to main.
- Stage files by name; no `git add -A` / `git add .`.
- Interim commits carry `[skip ci]`; the final pre-push commit must not.
- No file deletions or renames without the user's approval.
- Never modify pretzelslab/preetibuilds-33d6f6da. Give the user a patch instead.
- Before presenting a change: `npm test` and `npm run build` green; remind the user to test locally.
- Regression checklist: raaga grid + filters, Add Song (any raaga, inline, "I don't know"), title suggestion, listen and compare (narrow, play scale/pakad with drone, pick, "Not sure"), related songs, admin login/approve/reject, mobile layout.
