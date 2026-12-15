// Builds src/data/x-curated.json (the X feed fallback) from a raw export of posts.
// Usage: node scripts/curate-x.mjs raw.json   where raw.json = { "posts": [{ id, text, created_at }] }
// Only posts that pass config/x-filter.json are kept, so unrelated posts never land in the repo.
import { readFile, writeFile } from "node:fs/promises";
import { classify } from "../shared/xfilter.mjs";

const [, , rawPath] = process.argv;
if (!rawPath) { console.error("usage: node scripts/curate-x.mjs raw.json"); process.exit(1); }
const cfg = JSON.parse(await readFile(new URL("../config/x-filter.json", import.meta.url), "utf8"));
const raw = JSON.parse(await readFile(rawPath, "utf8"));
const posts = raw.posts
  .filter((p) => classify(p.text, cfg).keep)
  .map((p) => ({ id: p.id, text: p.text, created_at: p.created_at, url: "https://x.com/taisalless/status/" + p.id }));
const out = { account: { username: "taisalless", userId: "1292957611026010113" }, curatedAt: new Date().toISOString(), posts };
await writeFile(new URL("../src/data/x-curated.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(posts.length + " of " + raw.posts.length + " posts kept");
