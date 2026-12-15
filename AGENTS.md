# AGENTS.md

- Facts live only in `src/content.ts`, generated data and `src/data/x-curated.json`. Never invent numbers or links; every external link must pass `npm run check`.
- Verify: `npm run build`, `npm run test:unit`, `npm start` + `python3 tests/e2e.py`, `python3 scripts/shots.py`, `npm run check`, `bash tests/lighthouse.sh` (median of 3).
- Output stays static `dist/` plus the dependency-free Node server in `server/`. Every live source needs a fallback to the build snapshot.
- Secrets (GITHUB_TOKEN, X_BEARER_TOKEN) are server env only; never import server code that reads process.env into `src/`.
- X curated data must only contain posts that pass `config/x-filter.json` (a unit test enforces it).
- Do not mention the owner's health.
