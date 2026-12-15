import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, filterTech } from "../shared/xfilter.mjs";
import { cached, twitchLive, youtubeLive, youtubeLatest, shapeEvents, xPosts } from "../server/sources.mjs";
import cfg from "../config/x-filter.json" with { type: "json" };
import curated from "../src/data/x-curated.json" with { type: "json" };

const res = (body, status = 200) => new Response(body, { status });
const mockFetch = (routes) => async (url) => {
  for (const [k, v] of Object.entries(routes)) if (url.includes(k)) return typeof v === "function" ? v(url) : res(v);
  throw new Error("unmocked " + url);
};

test("x filter keeps tech, drops unrelated and blocked", () => {
  assert.equal(classify("Grok 5 vai mudar tudo no código", cfg).keep, true);
  assert.equal(classify("Starship catch hoje às 10h, bora assistir", cfg).keep, true);
  assert.equal(classify("bom dia rio de janeiro, que calor", cfg).keep, false);
  assert.equal(classify("eu ia sair hoje mas choveu muito aqui", cfg).keep, false, "pt 'ia' is not AI");
  assert.equal(classify("ai que dor de cabeça, preciso dormir", cfg).keep, false, "pt 'ai' is not AI");
  assert.equal(classify("A IA do Cursor é absurda mas a política tá um caos", cfg).keep, false, "blocklist wins");
  assert.equal(classify("Flamengo campeão!", cfg).keep, false);
});

test("filterTech returns 3..5 newest", () => {
  const posts = Array.from({ length: 9 }, (_, i) => ({ text: "Grok news number " + i + " about code", created_at: new Date(2026, 0, i + 1).toISOString() }));
  const out = filterTech(posts, cfg);
  assert.equal(out.length, 5);
  assert.match(out[0].text, /number 8/);
});

test("curated snapshot only contains posts that pass the filter", () => {
  assert.ok(curated.posts.length >= 3);
  for (const p of curated.posts) assert.equal(classify(p.text, cfg).keep, true, p.id);
});

test("twitch live/offline via decapi", async () => {
  assert.deepEqual(await twitchLive(mockFetch({ uptime: "lordd10 is offline" })), { live: false, uptime: undefined, title: undefined });
  const on = await twitchLive(mockFetch({ uptime: "1 hour, 5 minutes", title: "POE2 ao vivo" }));
  assert.equal(on.live, true);
  assert.equal(on.title, "POE2 ao vivo");
});

test("youtube live detection needs canonical watch id AND isLiveNow", async () => {
  const off = '<link rel="canonical" href="https://www.youtube.com/channel/UCx">';
  const upcoming = '<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk">"isLiveNow":false';
  const live = '<link rel="canonical" href="https://www.youtube.com/watch?v=abcdefghijk"><meta name="title" content="Live &amp; code">"isLiveNow":true';
  assert.equal((await youtubeLive(mockFetch({ "/live": off }), "UCx")).live, false);
  assert.equal((await youtubeLive(mockFetch({ "/live": upcoming }), "UCx")).live, false);
  assert.deepEqual(await youtubeLive(mockFetch({ "/live": live }), "UCx"), { live: true, videoId: "abcdefghijk", title: "Live & code" });
});

test("youtube RSS parsing and bad shape", async () => {
  const xml = "<feed><entry><yt:videoId>AAAAAAAAAAA</yt:videoId><title>Oi &amp; tchau</title><published>2026-12-10T00:00:00Z</published></entry></feed>";
  assert.deepEqual(await youtubeLatest(mockFetch({ feeds: xml }), "UCx"), [{ id: "AAAAAAAAAAA", title: "Oi & tchau", published: "2026-12-10T00:00:00Z" }]);
  await assert.rejects(youtubeLatest(mockFetch({ feeds: "<html>consent</html>" }), "UCx"));
});

test("github events shaping dedupes pushes", () => {
  const ev = [
    { type: "PushEvent", repo: { name: "eduardotai/a" }, payload: { ref: "refs/heads/main", head: "s1" }, created_at: "2026-12-02" },
    { type: "PushEvent", repo: { name: "eduardotai/a" }, payload: { ref: "refs/heads/main", head: "s0" }, created_at: "2026-12-01" },
    { type: "ReleaseEvent", repo: { name: "eduardotai/b" }, payload: { release: { name: "v1", html_url: "https://x" } }, created_at: "2026-11-30" },
  ];
  const out = shapeEvents(ev);
  assert.equal(out.length, 2);
  assert.equal(out[0].text, "push → main");
  assert.equal(out[1].kind, "release");
});

test("x posts: curated without token, filtered", async () => {
  const r = await xPosts(mockFetch({}), curated.account, cfg, [{ id: "1", text: "Grok build agents shipped today, code is wild", created_at: "2026-12-01", url: "u" }, { id: "2", text: "bom dia rio de janeiro, que calor", created_at: "2026-12-02", url: "u" }], "");
  assert.equal(r.source, "curated");
  assert.deepEqual(r.posts.map((p) => p.id), ["1"]);
});

test("cache serves last good value when refresh fails", async () => {
  let n = 0;
  const c = cached(0, async () => { n++; if (n > 1) throw new Error("down"); return { v: 1 }; });
  assert.equal((await c()).v, 1);
  const again = await c();
  assert.equal(again.v, 1);
  assert.equal(again.stale, true);
  const fresh = cached(0, async () => { throw new Error("down"); });
  await assert.rejects(fresh());
});

test("server: api JSON, 502 on failure, no path traversal", async () => {
  const { makeServer } = await import("../server/server.mjs");
  const srv = makeServer({ "/api/live": async () => ({ twitch: { live: true } }), "/api/github": async () => { throw new Error("x"); } });
  await new Promise((ok) => srv.listen(0, ok));
  const base = "http://127.0.0.1:" + srv.address().port;
  try {
    const live = await fetch(base + "/api/live");
    assert.equal(live.status, 200);
    assert.equal((await live.json()).twitch.live, true);
    assert.equal((await fetch(base + "/api/github")).status, 502);
    assert.equal((await fetch(base + "/api/nope")).status, 404);
    const trav = await fetch(base + "/..%2f..%2fpackage.json");
    assert.notEqual(trav.status, 200);
    assert.equal((await fetch(base + "/api/health")).status, 200);
    assert.equal((await fetch(base + "/", { method: "POST" })).status, 405);
  } finally {
    srv.close();
  }
});
