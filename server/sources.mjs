// Live data sources for /api/*. Every function takes an injectable fetch so tests can mock it.
import { filterTech } from "../shared/xfilter.mjs";
import { GH_USER, shapeEvents, shapeRepos } from "../shared/github-shape.mjs";
export { GH_USER, shapeEvents, shapeRepos };

export const CHANNELS = { lordd10: "UCc5xdDc4d6ZqYTHrwqbyAWg", orbitsignal: "UCXl6aycSLgjynMEIcWRKgZg" };
export const TWITCH_LOGIN = "lordd10";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";

/** @typedef {(url: string, init?: RequestInit) => Promise<Response>} Fetch */

/** @param {Fetch} f @param {string} url @param {RequestInit} [init] */
async function text(f, url, init = {}) {
  const r = await f(url, { ...init, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(url.split("?")[0] + " -> " + r.status);
  return r.text();
}

function decode(s) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

/** Latest uploads from the public RSS feed. @param {Fetch} f @param {string} channelId */
export async function youtubeLatest(f, channelId, n = 6) {
  const xml = await text(f, "https://www.youtube.com/feeds/videos.xml?channel_id=" + channelId);
  const items = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, n).map(([, e]) => ({
    id: (e.match(/<yt:videoId>([^<]+)/) || [])[1],
    title: decode((e.match(/<title>([^<]+)/) || [])[1] || ""),
    published: (e.match(/<published>([^<]+)/) || [])[1],
  }));
  if (!items.length || items.some((v) => !v.id)) throw new Error("youtube feed: unexpected shape");
  return items;
}

/**
 * Live check without an API key: /channel/<id>/live has a watch?v= canonical only while a
 * stream exists; "isLiveNow":true tells live apart from a scheduled/upcoming stream.
 * @param {Fetch} f @param {string} channelId
 */
export async function youtubeLive(f, channelId) {
  const html = await text(f, "https://www.youtube.com/channel/" + channelId + "/live", {
    headers: { "User-Agent": UA, "Accept-Language": "en", Cookie: "CONSENT=YES+1; SOCS=CAI" },
  });
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || "";
  const id = (canon.match(/[?&]v=([\w-]{11})/) || [])[1];
  const live = Boolean(id) && /"isLiveNow":true/.test(html);
  const title = live ? decode((html.match(/<meta name="title" content="([^"]*)"/) || [])[1] || "") : undefined;
  return { live, videoId: live ? id : undefined, title };
}

/** Twitch status via decapi.me (public, no key). @param {Fetch} f */
export async function twitchLive(f, login = TWITCH_LOGIN) {
  const up = (await text(f, "https://decapi.me/twitch/uptime/" + login)).trim();
  const live = Boolean(up) && !/offline|error|not found|invalid|does not exist/i.test(up);
  let title;
  if (live) title = (await text(f, "https://decapi.me/twitch/title/" + login).catch(() => "")).trim() || undefined;
  return { live, uptime: live ? up : undefined, title };
}

/** Recent repos + recent pushes. Token optional (server env GITHUB_TOKEN). @param {Fetch} f */
export async function github(f, token = process.env.GITHUB_TOKEN) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "eduardotai-portfolio", ...(token ? { Authorization: "Bearer " + token } : {}) };
  const get = async (p) => JSON.parse(await text(f, "https://api.github.com" + p, { headers }));
  const [repos, events] = await Promise.all([
    get("/users/" + GH_USER + "/repos?per_page=30&sort=pushed&type=owner"),
    get("/users/" + GH_USER + "/events/public?per_page=50").catch(() => []),
  ]);
  const activity = shapeEvents(events);
  // Public push events no longer carry commit messages; with a token (5000 req/h) look up the head commit.
  if (token) {
    await Promise.all(activity.slice(0, 4).filter((a) => a.kind === "push" && a.head).map(async (a) => {
      const c = await get("/repos/" + GH_USER + "/" + a.repo + "/commits/" + a.head).catch(() => null);
      if (c?.commit?.message) { a.text = c.commit.message.split("\n")[0]; a.url = c.html_url; }
    }));
  }
  for (const a of activity) delete a.head;
  return { ...shapeRepos(repos), activity };
}

/** Server-side TTL for GitHub: unauthenticated calls share 60 req/h per server IP. */
export const GITHUB_TTL = process.env.GITHUB_TOKEN ? 120_000 : 300_000;

/**
 * X posts. Live only with an X API bearer token in the server env (X_BEARER_TOKEN);
 * otherwise the curated snapshot. Both go through the same tech-only filter.
 * @param {Fetch} f @param {{userId: string}} account @param {any} cfg @param {any[]} curated
 */
export async function xPosts(f, account, cfg, curated, token = process.env.X_BEARER_TOKEN) {
  if (!token) return { source: "curated", posts: filterTech(curated, cfg) };
  const url = "https://api.x.com/2/users/" + account.userId + "/tweets?max_results=50&exclude=replies,retweets&tweet.fields=created_at";
  const j = JSON.parse(await text(f, url, { headers: { Authorization: "Bearer " + token } }));
  const posts = (j.data ?? []).map((t) => ({ id: t.id, text: t.text, created_at: t.created_at, url: "https://x.com/taisalless/status/" + t.id }));
  return { source: "x-api", posts: filterTech(posts, cfg) };
}

/** Tiny TTL cache that serves the last good value when a refresh fails. */
export function cached(ttlMs, fn) {
  let value, at = 0, inflight = null;
  return async () => {
    if (value !== undefined && Date.now() - at < ttlMs) return value;
    if (!inflight) {
      inflight = fn().then((v) => { value = { ...v, fetchedAt: new Date().toISOString() }; at = Date.now(); return value; })
        .catch((e) => { if (value !== undefined) return { ...value, stale: true }; throw e; })
        .finally(() => { inflight = null; });
    }
    return inflight;
  };
}
