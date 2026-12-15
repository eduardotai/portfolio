// Shapes GitHub API responses. Shared by the Node server, the build script and the browser.
export const GH_USER = "eduardotai";

/** @param {any[]} repos */
export function shapeRepos(repos) {
  const own = repos.filter((r) => !r.fork && !r.archived && r.name !== GH_USER);
  return {
    recent: own
      .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
      .slice(0, 6)
      .map((r) => ({ name: r.name, description: r.description, url: r.html_url, homepage: r.homepage || null, language: r.language, stars: r.stargazers_count, pushedAt: r.pushed_at })),
  };
}

/** Public push/create/release events -> short activity list. @param {any[]} events */
export function shapeEvents(events) {
  const out = [];
  for (const e of events) {
    const repo = e.repo?.name?.replace(GH_USER + "/", "") ?? "?";
    const url = "https://github.com/" + (e.repo?.name ?? GH_USER);
    if (e.type === "PushEvent") {
      const c = (e.payload?.commits ?? []).at(-1);
      const branch = (e.payload?.ref ?? "").replace("refs/heads/", "");
      const prev = out.at(-1);
      if (prev && prev.kind === "push" && prev.repo === repo) continue;
      out.push({ kind: "push", repo, url: c ? url + "/commit/" + c.sha : url + (branch ? "/commits/" + branch : ""), text: c ? c.message.split("\n")[0] : "push → " + (branch || "main"), date: e.created_at, head: c ? undefined : e.payload?.head });
    } else if (e.type === "ReleaseEvent") {
      out.push({ kind: "release", repo, url: e.payload?.release?.html_url ?? url, text: e.payload?.release?.name || e.payload?.release?.tag_name || "release", date: e.created_at });
    } else if (e.type === "CreateEvent" && e.payload?.ref_type === "repository") {
      out.push({ kind: "repo", repo, url, text: "novo repositório", date: e.created_at });
    } else if (e.type === "PullRequestEvent" && e.payload?.action === "closed" && e.payload?.pull_request?.merged) {
      out.push({ kind: "merge", repo, url: e.payload.pull_request.html_url, text: e.payload.pull_request.title, date: e.created_at });
    }
    if (out.length >= 6) break;
  }
  return out;
}

