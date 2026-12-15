// Production server: serves dist/ and a few cached /api/* endpoints. No dependencies.
// Run: npm run build && npm start   (PORT defaults to 3000)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CHANNELS, GITHUB_TTL, cached, github, twitchLive, xPosts, youtubeLatest, youtubeLive } from "./sources.mjs";

const ROOT = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
const readJSON = async (rel) => JSON.parse(await readFile(new URL(rel, import.meta.url), "utf8"));
const xCfg = await readJSON("../config/x-filter.json");
const xCurated = await readJSON("../src/data/x-curated.json");

export function makeApi(f = fetch) {
  const settle = (p) => p.then((v) => v, () => null);
  return {
    "/api/live": cached(60_000, async () => {
      const [twitch, youtube] = await Promise.all([settle(twitchLive(f)), settle(youtubeLive(f, CHANNELS.lordd10))]);
      if (!twitch && !youtube) throw new Error("all live sources failed");
      return { twitch: twitch ?? { live: false, error: true }, youtube: youtube ?? { live: false, error: true } };
    }),
    "/api/youtube": cached(120_000, async () => {
      const [lordd10, orbitsignal] = await Promise.all([youtubeLatest(f, CHANNELS.lordd10), settle(youtubeLatest(f, CHANNELS.orbitsignal))]);
      return { lordd10, orbitsignal: orbitsignal ?? [] };
    }),
    "/api/github": cached(GITHUB_TTL, () => github(f)),
    "/api/x": cached(300_000, () => xPosts(f, xCurated.account, xCfg, xCurated.posts)),
  };
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon", ".webp": "image/webp" };
const SEC = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" };

export function makeServer(api = makeApi()) {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, SEC).end(); return; }
    if (url.pathname === "/api/health") { res.writeHead(200, { ...SEC, "Content-Type": "application/json" }).end('{"ok":true}'); return; }
    const handler = api[url.pathname];
    if (handler) {
      try {
        const body = JSON.stringify(await handler());
        res.writeHead(200, { ...SEC, "Content-Type": "application/json", "Cache-Control": "public, max-age=30" }).end(req.method === "HEAD" ? undefined : body);
      } catch (e) {
        console.error(url.pathname, e instanceof Error ? e.message : e);
        res.writeHead(502, { ...SEC, "Content-Type": "application/json", "Cache-Control": "no-store" }).end('{"error":"upstream unavailable"}');
      }
      return;
    }
    if (url.pathname.startsWith("/api/")) { res.writeHead(404, { ...SEC, "Content-Type": "application/json" }).end('{"error":"not found"}'); return; }
    // static files; anything outside dist/ is refused
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    const file = normalize(join(ROOT, rel));
    if (!file.startsWith(ROOT)) { res.writeHead(403, SEC).end(); return; }
    try {
      const s = await stat(file);
      if (!s.isFile()) throw new Error("not a file");
      let data = await readFile(file);
      // tell the client this host has /api/* (static hosts never get this tag, so they skip the API calls)
      if (rel === "/index.html") data = Buffer.from(data.toString("utf8").replace("</head>", '<meta name="portfolio-api" content="1"></head>'));
      const immutable = rel.startsWith("/assets/");
      res.writeHead(200, { ...SEC, "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate" });
      res.end(req.method === "HEAD" ? undefined : data);
    } catch {
      res.writeHead(404, { ...SEC, "Content-Type": "text/plain; charset=utf-8" }).end("404");
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  makeServer().listen(port, () => console.log("portfolio on http://localhost:" + port));
}
