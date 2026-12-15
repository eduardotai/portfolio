// Build-time data: GitHub profile/repos and latest YouTube videos.
// Writes src/data/generated.json and public/avatar.jpg. If the network fails,
// the previously committed files are kept so the build still works offline.
import { writeFile, readFile, mkdir } from "node:fs/promises";
import { shapeEvents } from "../shared/github-shape.mjs";

const USER = "eduardotai";
const YT = { lordd10: "UCc5xdDc4d6ZqYTHrwqbyAWg", orbitsignal: "UCXl6aycSLgjynMEIcWRKgZg" };
const OUT = new URL("../src/data/generated.json", import.meta.url);
const AVATAR = new URL("../public/avatar.jpg", import.meta.url);

const gh = (path) =>
  fetch("https://api.github.com" + path, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "eduardotai-portfolio-build",
      ...(process.env.GITHUB_TOKEN ? { Authorization: "Bearer " + process.env.GITHUB_TOKEN } : {}),
    },
    signal: AbortSignal.timeout(15000),
  }).then((r) => {
    if (!r.ok) throw new Error("GitHub " + path + " -> " + r.status);
    return r.json();
  });

function decode(s) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

async function youtube(channelId) {
  const r = await fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + channelId, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("YouTube feed -> " + r.status);
  const xml = await r.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 6).map(([, e]) => ({
    id: e.match(/<yt:videoId>([^<]+)/)[1],
    title: decode(e.match(/<title>([^<]+)/)[1]),
    published: e.match(/<published>([^<]+)/)[1],
  }));
}

async function main() {
  const [user, repos, events] = await Promise.all([gh("/users/" + USER), gh("/users/" + USER + "/repos?per_page=100&type=owner"), gh("/users/" + USER + "/events/public?per_page=50").catch(() => [])]);
  const own = repos.filter((r) => !r.fork && !r.archived && r.name !== USER);
  const langs = {};
  for (const r of own) if (r.language) langs[r.language] = (langs[r.language] || 0) + 1;
  const data = {
    fetchedAt: new Date().toISOString(),
    github: {
      login: user.login,
      followers: user.followers,
      publicRepos: user.public_repos,
      since: user.created_at,
      stars: own.reduce((s, r) => s + r.stargazers_count, 0),
      languages: Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 6),
      recent: own
        .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
        .slice(0, 6)
        .map((r) => ({ name: r.name, description: r.description, url: r.html_url, homepage: r.homepage || null, language: r.language, stars: r.stargazers_count, pushedAt: r.pushed_at })),
      activity: shapeEvents(events).map(({ head, ...a }) => a),
    },
    youtube: { lordd10: await youtube(YT.lordd10), orbitsignal: await youtube(YT.orbitsignal) },
  };
  await mkdir(new URL("../src/data/", import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(data, null, 2) + "\n");
  const av = await fetch(user.avatar_url + "&s=320", { signal: AbortSignal.timeout(15000) });
  if (av.ok) await writeFile(AVATAR, Buffer.from(await av.arrayBuffer()));
  console.log("data: " + own.length + " repos, " + data.youtube.lordd10.length + " + " + data.youtube.orbitsignal.length + " videos");
}

main().catch(async (e) => {
  try {
    await readFile(OUT);
    console.warn("fetch-data: network failed (" + e.message + "); keeping committed data");
  } catch {
    console.error("fetch-data: failed and no committed data", e);
    process.exit(1);
  }
});
