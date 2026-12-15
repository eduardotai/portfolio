// Link check: every external href in dist/index.html must answer 2xx/3xx.
// Sites that block bots (LinkedIn 999, Cloudflare 403) are reported as "blocked", not failures.
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
const urls = [...new Set([...html.matchAll(/<a [^>]*href="(https?:[^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")))];
const BLOCKERS = { "www.linkedin.com": [999], "www.pathofexile.com": [403] };
let failed = 0;
const get = (u, opts) => fetch(u, opts).catch(() => new Promise((ok) => setTimeout(ok, 1500)).then(() => fetch(u, opts)));
const rows = await Promise.all(urls.map(async (u) => {
  try {
    const r = await get(u, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36", "Accept-Language": "pt-BR" }, signal: AbortSignal.timeout(20000) });
    await r.body?.cancel(); // free the socket; only the status matters
    const host = new URL(u).hostname;
    const state = r.status < 400 ? "ok" : (BLOCKERS[host] || []).includes(r.status) ? "blocked" : "FAIL";
    if (state === "FAIL") failed++;
    return state + " " + r.status + " " + u;
  } catch (e) {
    failed++;
    return "FAIL ERR " + u + " (" + e.message + ")";
  }
}));
console.log(rows.sort().join("\n"));
console.log(urls.length + " links, " + failed + " failed");
process.exit(failed ? 1 : 0);
