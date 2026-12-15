#!/usr/bin/env bash
# Lighthouse x3 (mobile + desktop), prints the median of each metric.
# Usage: bash tests/lighthouse.sh <url> <label> [extra lighthouse args...]
set -u
URL="$1"; LABEL="$2"; shift 2
OUT=/tmp/lh-portfolio; mkdir -p "$OUT"
CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"; export CHROME_PATH
for i in 1 2 3; do
  for preset in mobile desktop; do
    args=(); [ "$preset" = desktop ] && args=(--preset=desktop)
    npx -y lighthouse@13.8.0 "$URL" --quiet --chrome-flags="--headless=new --no-sandbox" \
      --only-categories=performance,accessibility,best-practices,seo --output=json --output-path="$OUT/$LABEL-$preset-$i.json" "${args[@]}" "$@" >/dev/null 2>&1
  done
done
node scripts/lh-median.mjs "$OUT" "$LABEL"
