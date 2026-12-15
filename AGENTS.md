# AGENTS.md

- Facts live only in `src/content.ts` (and generated data). Never invent numbers or links; every external link must pass `npm run check`.
- Verify: `npm run build` (or `build:offline`), `npm run preview`, `python3 scripts/shots.py`, `npm run check`, Lighthouse median of 3 on the preview.
- Output is static `dist/`. Don't add a framework or runtime server.
- Source files are written without backticks in some places on purpose (string concatenation); keep the style.
- Do not mention the owner's health.
