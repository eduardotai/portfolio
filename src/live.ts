// Runtime data: live status, latest videos, GitHub activity and the X feed.
// Order of preference: our server (/api/*) -> public CORS-friendly sources -> build-time snapshot.
import { activityItems, orbitFeedItems, repoItems, techPosts, videosInner, xPostItems, type Activity, type Repo, type Video, type XPost } from "./render.ts";
import { applyLang, setText, tr } from "./i18n.ts";

export const POLL_MS = 90_000;
const GH_DIRECT_EVERY = 4; // direct GitHub API (60 req/h per visitor) only every 4th tick
const CHANNEL = "UCc5xdDc4d6ZqYTHrwqbyAWg";

export interface LiveState {
  twitch: { live: boolean; title?: string; uptime?: string };
  youtube: { live: boolean; videoId?: string; title?: string };
}
export const state: { live: LiveState; repos: Repo[]; videos: Video[]; posts: XPost[]; server: boolean | null } = {
  live: { twitch: { live: false }, youtube: { live: false } },
  repos: [],
  videos: [],
  posts: [],
  server: null,
};
// The Node server marks index.html; without the tag (static hosting) go straight to the public fallbacks.
if (!document.querySelector('meta[name="portfolio-api"]')) state.server = false;

/** Fetch JSON with a timeout; non-JSON (e.g. a static host's HTML fallback) counts as failure. */
async function getJSON<T>(url: string, ms = 8000): Promise<T> {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { Accept: "application/json" } });
  if (!r.ok) throw Object.assign(new Error(url + " " + r.status), { status: r.status });
  if (!(r.headers.get("content-type") ?? "").includes("json")) throw Object.assign(new Error("not json"), { status: 404 });
  return r.json() as Promise<T>;
}

/** Our server's endpoint, or null when there is no server (static hosting) or it failed. */
async function api<T>(path: string): Promise<T | null> {
  if (state.server === false) return null;
  try {
    const j = await getJSON<T>(path);
    state.server = true;
    return j;
  } catch (e) {
    if ((e as { status?: number }).status === 404 && state.server === null) state.server = false;
    return null;
  }
}

async function liveFallback(): Promise<LiveState> {
  // Twitch via decapi.me (CORS *). YouTube live pages block CORS, so without the server it stays "not live".
  try {
    const r = await fetch("https://decapi.me/twitch/uptime/lordd10", { signal: AbortSignal.timeout(6000) });
    const up = (await r.text()).trim();
    const live = r.ok && !!up && !/offline|error|not found|invalid|does not exist/i.test(up);
    return { twitch: { live, uptime: live ? up : undefined }, youtube: { live: false } };
  } catch {
    return state.live;
  }
}

async function videosFallback(): Promise<Video[] | null> {
  // decapi gives only the newest upload ("Title - https://youtu.be/ID"); prepend it if it's new.
  try {
    const r = await fetch("https://decapi.me/youtube/latest_video?id=" + CHANNEL, { signal: AbortSignal.timeout(6000) });
    const txt = (await r.text()).trim();
    const m = txt.match(/^(.*) - https:\/\/youtu\.be\/([\w-]{11})$/);
    if (!r.ok || !m) return null;
    if (state.videos.some((v) => v.id === m[2])) return null;
    return [{ id: m[2], title: m[1], published: new Date().toISOString() }, ...state.videos].slice(0, 6);
  } catch {
    return null;
  }
}

async function githubFallback(): Promise<{ recent: Repo[]; activity: Activity[] } | null> {
  try {
    const [repos, events] = await Promise.all([
      getJSON<any[]>("https://api.github.com/users/eduardotai/repos?per_page=30&sort=pushed&type=owner").catch(() => null),
      getJSON<any[]>("https://api.github.com/users/eduardotai/events/public?per_page=50").catch(() => null),
    ]);
    if (!repos) return null; // rate limited (403/429) -> keep snapshot
    const { shapeRepos, shapeEvents } = await import("../shared/github-shape.mjs");
    return { recent: shapeRepos(repos).recent, activity: events ? shapeEvents(events).map(({ head: _h, ...a }: any) => a) : [] };
  } catch {
    return null;
  }
}

/* ---------- DOM updates ---------- */
function swap(id: string, html: string) {
  const el = document.getElementById(id);
  if (!el || el.innerHTML === html) return false;
  el.innerHTML = html;
  applyLang(el);
  return true;
}

export function renderLive(s: LiveState) {
  state.live = s;
  const banner = document.getElementById("live-banner");
  if (!banner) return;
  const any = s.twitch.live || s.youtube.live;
  document.body.classList.toggle("is-live", any);
  document.querySelectorAll<HTMLElement>(".ld-twitch").forEach((d) => (d.hidden = !s.twitch.live));
  document.querySelectorAll<HTMLElement>(".ld-youtube").forEach((d) => (d.hidden = !s.youtube.live));
  const status = document.getElementById("twitch-status");
  if (status) s.twitch.live ? setText(status, "ao vivo agora", "live now") : setText(status, "lordd10", "lordd10");
  const line = document.getElementById("twitch-line");
  if (line) s.twitch.live ? setText(line, "AO VIVO" + (s.twitch.uptime ? " há " + s.twitch.uptime : ""), "LIVE" + (s.twitch.uptime ? " for " + s.twitch.uptime : "")) : setText(line, "lordd10 · ver canal", "lordd10 · see channel");
  if (!any) { banner.hidden = true; banner.querySelector("#lb-player")!.innerHTML = ""; banner.dataset.on = ""; return; }
  banner.hidden = false;
  const tabs = document.getElementById("lb-tabs")!;
  const both = s.twitch.live && s.youtube.live;
  tabs.hidden = !both;
  if (both && !tabs.childElementCount) {
    tabs.innerHTML = '<button data-p="twitch">Twitch</button><button data-p="youtube">YouTube</button>';
    tabs.addEventListener("click", (e) => { const p = (e.target as HTMLElement).dataset.p; if (p) showPlatform(p as "twitch" | "youtube"); });
  }
  const current = banner.dataset.on as "twitch" | "youtube" | "";
  const pick = current && s[current].live ? current : s.twitch.live ? "twitch" : "youtube";
  showPlatform(pick, current === pick);
}

function showPlatform(p: "twitch" | "youtube", keepPlayer = false) {
  const s = state.live;
  const banner = document.getElementById("live-banner")!;
  const where = document.getElementById("lb-where")!;
  const title = document.getElementById("lb-title")!;
  const open = document.getElementById("lb-open") as HTMLAnchorElement;
  const player = document.getElementById("lb-player")!;
  banner.dataset.on = p;
  banner.classList.toggle("on-youtube", p === "youtube");
  document.querySelectorAll<HTMLElement>("#lb-tabs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.p === p)));
  if (p === "twitch") {
    setText(where, "na Twitch", "on Twitch");
    title.textContent = s.twitch.title ?? "";
    open.href = "https://www.twitch.tv/lordd10";
  } else {
    setText(where, "no YouTube", "on YouTube");
    title.textContent = s.youtube.title ?? "";
    open.href = s.youtube.videoId ? "https://www.youtube.com/watch?v=" + s.youtube.videoId : "https://www.youtube.com/@lordd10/live";
  }
  if (keepPlayer && player.firstElementChild) return;
  const src = p === "twitch"
    ? "https://player.twitch.tv/?channel=lordd10&muted=true&parent=" + encodeURIComponent(location.hostname)
    : "https://www.youtube-nocookie.com/embed/" + (s.youtube.videoId ?? "live_stream?channel=" + CHANNEL) + (s.youtube.videoId ? "?" : "&") + "autoplay=1&mute=1";
  const f = document.createElement("iframe");
  f.src = src;
  f.title = p === "twitch" ? "Twitch: lordd10 ao vivo" : "YouTube: lordd10 ao vivo";
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.loading = "lazy";
  player.replaceChildren(f);
}

export function renderVideos(v: Video[]) {
  if (!v.length) return;
  const changed = v[0].id !== state.videos[0]?.id;
  state.videos = v;
  if (changed) swap("yt-videos", videosInner(v));
}

export function renderGithub(g: { recent: Repo[]; activity: Activity[] }) {
  state.repos = g.recent;
  swap("gh-recent", repoItems(g.recent));
  swap("gh-activity", activityItems(g.activity));
  const chip = document.getElementById("gh-live");
  if (chip) chip.hidden = false;
}

export function renderPosts(posts: XPost[], source: string) {
  const tech = techPosts(posts);
  if (!tech.length) return;
  state.posts = tech;
  swap("x-feed", xPostItems(tech));
  const src = document.getElementById("x-source");
  if (src) source === "x-api" ? setText(src, "· atualizado ao vivo", "· live") : setText(src, "· seleção recente", "· recent picks");
}

/* ---------- polling loop ---------- */
let tick = 0;
let last = 0;
let timer: number | undefined;

export async function refresh() {
  last = Date.now();
  const n = tick++;
  const [live, yt, gh, x] = await Promise.all([
    api<LiveState>("/api/live"),
    api<{ lordd10: Video[]; orbitsignal: Video[] }>("/api/youtube"),
    n % 2 === 0 ? api<{ recent: Repo[]; activity: Activity[] }>("/api/github") : Promise.resolve(null),
    n % 3 === 0 ? api<{ posts: XPost[]; source: string }>("/api/x") : Promise.resolve(null),
  ]);
  renderLive(live ?? (await liveFallback()));
  if (yt) {
    renderVideos(yt.lordd10);
    if (yt.orbitsignal?.length) swap("orbit-feed-items", orbitFeedItems(yt.orbitsignal));
  } else {
    const v = await videosFallback();
    if (v) renderVideos(v);
  }
  if (gh) renderGithub(gh);
  else if (state.server === false && n % GH_DIRECT_EVERY === 0) {
    const g = await githubFallback();
    if (g) renderGithub(g);
  }
  if (x) renderPosts(x.posts, x.source);
}

export function startLive(initialVideos: Video[]) {
  state.videos = initialVideos;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(async () => { if (!document.hidden) await refresh(); schedule(); }, POLL_MS); };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - last > POLL_MS) refresh().then(schedule);
  });
  refresh().finally(schedule);
}

export { tr };
