// Renders the whole page to static HTML at build time (see vite.config.ts).
import { ABOUT, EXTRA_LINKS, ORBITS, PERSON, PROJECTS, SOCIALS, type L, type Project, type SocialLink } from "./content.ts";
import { ICONS } from "./icons.ts";
import data from "./data/generated.json" with { type: "json" };
import xCurated from "./data/x-curated.json" with { type: "json" };
import xCfg from "../config/x-filter.json" with { type: "json" };
import { filterTech } from "../shared/xfilter.mjs";

export type Data = typeof data;
export interface Video { id: string; title: string; published: string }
export interface Repo { name: string; description: string | null; url: string; homepage: string | null; language: string | null; stars: number; pushedAt: string }
export interface Activity { kind: string; repo: string; url: string; text: string; date: string }
export interface XPost { id: string; text: string; created_at: string; url: string }

export function videosInner(yt: Video[]): string {
  return (yt[0] ? video(yt[0], true) : "") + '<div class="video-list">' + yt.slice(1, 4).map((v) => video(v, false)).join("") + "</div>";
}

export function orbitFeedItems(list: Video[]): string {
  return list.slice(0, 3).map((v) => '<a class="feed-item" href="https://www.youtube.com/watch?v=' + esc(v.id) + '" target="_blank" rel="noopener"><span>' + esc(v.title) + '</span><time datetime="' + esc(v.published) + '">' + fmtDate(v.published) + "</time></a>").join("");
}

export function repoItems(recent: Repo[]): string {
  return recent.map((r) => '<a class="repo" href="' + esc(r.url) + '" target="_blank" rel="noopener"><span class="repo-name">' + icon("code") + esc(r.name) + '</span><span class="repo-desc">' + esc(r.description ?? "") + '</span><span class="repo-meta">' + (r.language ? esc(r.language) + " · " : "") + fmtDate(r.pushedAt) + "</span></a>").join("");
}

const ACT_LABEL: Record<string, [string, string]> = { push: ["push", "push"], release: ["release", "release"], repo: ["novo repo", "new repo"], merge: ["merge", "merge"] };
export function activityItems(list: Activity[]): string {
  if (!list.length) return '<li class="muted">' + t("Sem atividade pública recente.", "No recent public activity.") + "</li>";
  return list.map((a) => {
    const [pt, en] = ACT_LABEL[a.kind] ?? [a.kind, a.kind];
    return '<li><span class="act-kind k-' + esc(a.kind) + '">' + t(pt, en) + '</span><a href="' + esc(a.url) + '" target="_blank" rel="noopener"><b>' + esc(a.repo) + "</b> " + esc(a.text) + '</a><time datetime="' + esc(a.date) + '">' + fmtDate(a.date) + "</time></li>";
  }).join("");
}

export function xPostItems(posts: XPost[]): string {
  return posts.map((p) => '<li class="xpost"><a href="' + esc(p.url) + '" target="_blank" rel="noopener"><span class="xpost-head">' + icon("x") + '<b>Eduardo Tai</b> <span class="muted">@taisalless · ' + fmtDate(p.created_at) + '</span></span><span class="xpost-text">' + esc(p.text.replace(/https:\/\/t\.co\/\w+/g, "").trim()) + "</span></a></li>").join("");
}

export function techPosts(posts: XPost[]): XPost[] {
  return filterTech(posts, xCfg) as XPost[];
}

/** Static solar-system fallback (also the keyboard/screen-reader path): planets are real buttons. */
export function solarFallback(): string {
  return '<div class="solar-static" aria-hidden="false"><div class="sun"><img src="/avatar.jpg" alt="" width="72" height="72" loading="lazy"></div>' +
    PROJECTS.map((p, i) => {
      const ring = 1 + (i % 4);
      const ang = (i * 137.5) % 360;
      return '<button class="planet-btn" data-project="' + p.id + '" aria-label="' + esc(p.name) + '" style="--ring:' + ring + ";--ang:" + ang + "deg;--accent:" + p.accent + '"><span class="planet-dot"></span><span class="planet-name">' + esc(p.name) + "</span></button>";
    }).join("") + '<div class="ring r-1"></div><div class="ring r-2"></div><div class="ring r-3"></div><div class="ring r-4"></div></div>';
}

export function planetCardBody(p: Project): string {
  const links = [
    p.url ? '<a class="chip-link" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + icon("arrow") + t("Abrir", "Open") + "</a>" : "",
    p.repo ? '<a class="chip-link ghost" href="' + esc(p.repo) + '" target="_blank" rel="noopener">' + icon("github") + t("Código", "Code") + "</a>" : "",
  ].join("");
  return '<div class="pc-inner" style="--accent:' + p.accent + '"><p class="card-kind">' + t(p.kind) + '</p><h3 id="pc-title">' + esc(p.name) + '</h3><p class="card-blurb">' + t(p.blurb) + '</p><ul class="tags">' + p.tags.map((x) => "<li>" + esc(x) + "</li>").join("") + '</ul><div class="card-links">' + (links || '<span class="muted">' + t("Sem link público", "No public link") + "</span>") + "</div></div>";
}

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Translatable inline text: PT is rendered, EN is kept for the language toggle. */
export function t(l: L | string, en?: string): string {
  const v = typeof l === "string" ? { pt: l, en: en ?? l } : l;
  return '<span data-en="' + esc(v.en) + '">' + esc(v.pt) + "</span>";
}

const EXTRA_ICONS: Record<string, string> = {
  game: '<path d="M6 7h12a5 5 0 0 1 4.6 7l-1.3 3a2.6 2.6 0 0 1-4.3.7L14.6 15H9.4L7 17.7A2.6 2.6 0 0 1 2.7 17l-1.3-3A5 5 0 0 1 6 7Zm1 3v2H5v2h2v2h2v-2h2v-2H9v-2H7Zm9.5 1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm3-2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/>',
  arrow: '<path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  code: '<path d="m8 8-4 4 4 4m8-8 4 4-4 4M14 5l-4 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  spark: '<path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7L12 2Zm7 13 1 2.7 2.7 1-2.7 1-1 2.6-1-2.6-2.6-1 2.6-1 1-2.7Z"/>',
  wheel: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3a7 7 0 0 1 6.7 5h-3.2a3.6 3.6 0 0 0-7 0H5.3A7 7 0 0 1 12 5Zm-7 7.5h3.5l2 2.2v3.7A7 7 0 0 1 5 12.5Zm8.5 5.9v-3.7l2-2.2H19a7 7 0 0 1-5.5 5.9Z"/>',
  rocket: '<path d="M14 3c3.6-1 6-.4 7 .6 1 1 1.6 3.4.6 7-1 3.4-3.7 6.3-6.6 8.2V22l-3-2-3-3-2-3H4.2C6 11 9 8 12 7a10 10 0 0 1 2-4Zm1.5 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM5.5 16.5c1-1 2.5-1 3.3-.2.9.8.8 2.3-.2 3.3-1 1-4.6 1.9-4.6 1.9s.6-3.9 1.5-5Z"/>',
  search: '<path d="m21 21-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};

export function icon(name: string, cls = "ico"): string {
  const d = ICONS[name];
  const inner = d ? '<path d="' + d + '"/>' : EXTRA_ICONS[name] ?? "";
  return '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + inner + "</svg>";
}

function ext(url: string): string {
  return url.startsWith("mailto:") ? "" : ' target="_blank" rel="noopener"';
}

function socialBtn(s: SocialLink): string {
  const live = s.id === "twitch" || s.id === "youtube" ? '<span class="live-dot ld-' + s.id + '" hidden aria-hidden="true"></span>' : "";
  return (
    '<a class="social s-' + s.id + '" href="' + esc(s.url) + '"' + ext(s.url) + ' data-link="' + esc(s.label) + '">' +
    icon(s.icon) + '<span class="social-txt"><b>' + esc(s.label) + "</b><small>" + esc(s.handle) + "</small></span>" + live + "</a>"
  );
}

function card(p: Project, i: number): string {
  const main = p.url ?? p.repo;
  const links = [
    p.url ? '<a class="chip-link" href="' + esc(p.url) + '"' + ext(p.url) + ">" + icon("arrow") + t("Abrir", "Open") + "</a>" : "",
    p.repo ? '<a class="chip-link ghost" href="' + esc(p.repo) + '"' + ext(p.repo) + ">" + icon("github") + t("Código", "Code") + "</a>" : "",
  ].join("");
  return (
    '<article class="card' + (p.featured ? " featured" : "") + '" style="--accent:' + p.accent + ";--i:" + i + '" data-tilt>' +
    '<div class="card-glow" aria-hidden="true"></div>' +
    '<p class="card-kind">' + t(p.kind) + "</p>" +
    "<h3>" + (main ? '<a class="card-title" href="' + esc(main) + '"' + ext(main) + ">" + esc(p.name) + "</a>" : esc(p.name)) + "</h3>" +
    '<p class="card-blurb">' + t(p.blurb) + "</p>" +
    '<ul class="tags">' + p.tags.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" +
    (links ? '<div class="card-links">' + links + "</div>" : '<div class="card-links"><span class="muted">' + t("Sem link público", "No public link") + "</span></div>") +
    "</article>"
  );
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });
}

export function video(v: Video, big: boolean): string {
  return (
    '<figure class="video' + (big ? " big" : "") + '">' +
    '<button class="yt" data-yt="' + esc(v.id) + '" aria-label="' + esc("Assistir: " + v.title) + '">' +
    '<img src="https://i.ytimg.com/vi/' + esc(v.id) + "/" + (big ? "hqdefault" : "mqdefault") + '.jpg" alt="" loading="lazy" decoding="async" width="480" height="' + (big ? 360 : 270) + '">' +
    '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span></button>' +
    '<figcaption><a href="https://www.youtube.com/watch?v=' + esc(v.id) + '" target="_blank" rel="noopener">' + esc(v.title) + "</a><time datetime=\"" + esc(v.published) + "\">" + fmtDate(v.published) + "</time></figcaption></figure>"
  );
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", HTML: "#e34c26", Python: "#3572A5", CSS: "#663399", SCSS: "#c6538c", Rust: "#dea584",
};

export function renderApp(d: Data = data): string {
  const gh = d.github;
  const totalLang = gh.languages.reduce((s, [, n]) => s + (n as number), 0) || 1;
  const yt = d.youtube.lordd10;
  const orbit = d.youtube.orbitsignal;
  const years = new Date(d.fetchedAt).getUTCFullYear() - new Date(gh.since).getUTCFullYear();

  const nav =
    '<header class="topbar"><a class="brand" href="#top" aria-label="Eduardo Tai, início"><span class="brand-dot" aria-hidden="true"></span><span>eduardo<span class="muted">.tai</span></span></a>' +
    '<nav aria-label="Seções"><a href="#orbita">' + t("Órbita", "Orbit") + '</a><a href="#projetos">' + t("Projetos", "Projects") + '</a><a href="#videos">' + t("Vídeos", "Videos") + '</a><a href="#github">GitHub</a><a href="#sobre">' + t("Sobre", "About") + "</a></nav>" +
    '<div class="top-actions"><button class="kbd-btn" id="open-palette">' + icon("search") + '<span class="sr">' + t("Busca rápida", "Quick search") + '</span><span class="kbd-hint"><kbd>Ctrl</kbd><kbd>K</kbd></span></button>' +
    '<button class="lang" id="lang"><span id="lang-code" aria-hidden="true">EN</span><span class="sr">' + t("Switch to English", "Mudar para português") + '</span></button></div></header>';

  const hero =
    '<section class="hero" id="top">' +
    '<div class="hero-photo"><div class="orbit-ring r1" aria-hidden="true"></div><div class="orbit-ring r2" aria-hidden="true"></div>' +
    '<img src="/avatar.jpg" alt="Foto de Eduardo Tai" data-en-alt="Photo of Eduardo Tai" width="160" height="160" fetchpriority="high"></div>' +
    '<p class="eyebrow"><span class="pulse" aria-hidden="true"></span>' + t("Rio de Janeiro · aberto a trabalho remoto", "Rio de Janeiro · open to remote work") + "</p>" +
    '<h1>Eduardo <span class="grad">Tai</span></h1>' +
    '<p class="lede">' + t("Construo produtos com IA: jogos, plataformas de física e ferramentas pra devs. Sim racer, streamer e fundador da Orbits.", "I build products with AI: games, physics platforms and developer tools. Sim racer, streamer and founder of Orbits.") + "</p>" +
    '<div class="socials">' + SOCIALS.map(socialBtn).join("") + "</div>" +
    '<div class="live-banner" id="live-banner" hidden role="status"><div class="lb-head"><span class="lb-badge">' + t("AO VIVO", "LIVE") + '</span><span class="lb-where" id="lb-where"></span><span class="lb-title" id="lb-title"></span><a class="lb-open" id="lb-open" href="https://www.twitch.tv/lordd10" target="_blank" rel="noopener">' + t("Abrir", "Open") + " " + icon("arrow") + '</a></div><div class="lb-tabs" id="lb-tabs" hidden></div><div class="lb-player" id="lb-player"></div></div>' +
    '<p class="hero-meta">' +
    '<a href="#projetos"><b>' + PROJECTS.length + "</b> " + t("projetos", "projects") + "</a>" +
    '<a href="#github"><b>' + gh.publicRepos + "</b> " + t("repos públicos", "public repos") + "</a>" +
    '<a href="https://www.twitch.tv/lordd10" target="_blank" rel="noopener"><b>Twitch</b> <span id="twitch-status">lordd10</span></a>' +
    "</p>" +
    '<p class="palette-tip">' + t("Dica: aperte", "Tip: press") + " <kbd>Ctrl</kbd> + <kbd>K</kbd> " + t("pra pular pra qualquer link.", "to jump to any link.") + "</p>" +
    "</section>";

  const solar =
    '<section id="orbita" class="section solar-section"><div class="section-head"><p class="kicker">01</p><h2>' + t("Meu sistema solar", "My solar system") + "</h2>" +
    '<p class="section-sub">' + t("Cada planeta é um projeto orbitando em volta de mim. Passe o mouse pra ver o nome e clique pra abrir.", "Each planet is a project orbiting me. Hover to see its name, click to open it.") + "</p></div>" +
    '<div class="solar" id="solar">' + solarFallback() + '<div class="solar-tip" id="solar-tip" hidden></div></div></section>';

  const xFeed =
    '<section id="x" class="section"><div class="section-head"><p class="kicker">05</p><h2>' + t("X ao vivo", "Live on X") + "</h2>" +
    '<p class="section-sub">' + t("Só os meus posts de tecnologia: IA, Grok, SpaceX, Tesla, robôs, código, games e sim racing.", "Only my tech posts: AI, Grok, SpaceX, Tesla, robots, code, games and sim racing.") + ' <span class="muted small" id="x-source"></span></p></div>' +
    '<ol class="xfeed" id="x-feed">' + xPostItems(techPosts(xCurated.posts)) + "</ol>" +
    '<a class="more" href="https://x.com/taisalless" target="_blank" rel="noopener">' + t("Ver tudo no X", "See everything on X") + " " + icon("arrow") + "</a></section>";

  const projects =
    '<section id="projetos" class="section"><div class="section-head"><p class="kicker">02</p><h2>' + t("Projetos", "Projects") + "</h2>" +
    '<p class="section-sub">' + t("Tudo que está no ar, com link direto.", "Everything that's live, with a direct link.") + "</p></div>" +
    '<div class="grid">' + PROJECTS.map(card).join("") + "</div></section>";

  const orbits =
    '<section id="orbits" class="section orbits"><div class="orbits-inner">' +
    '<div><p class="kicker">03</p><h2>Orbits</h2><p class="section-sub big">' + t(ORBITS.blurb) + "</p>" +
    '<div class="orbit-links">' + [PROJECTS[0], PROJECTS[7]].map((p) => '<a class="pill" href="' + esc(p.url!) + '" target="_blank" rel="noopener">' + esc(p.name) + "</a>").join("") +
    EXTRA_LINKS.slice(0, 2).map((s) => '<a class="pill" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + icon(s.icon) + esc(s.handle) + "</a>").join("") + "</div></div>" +
    '<div class="orbit-feed"><p class="feed-title">' + icon("youtube") + t("Último no Orbit Signal", "Latest on Orbit Signal") + "</p>" +
    '<div id="orbit-feed-items">' + orbitFeedItems(orbit) + "</div>" +
    "</div></div></section>";

  const videos =
    '<section id="videos" class="section"><div class="section-head"><p class="kicker">04</p><h2>' + t("Vídeos & lives", "Videos & streams") + "</h2>" +
    '<p class="section-sub">' + t("Making-of dos meus jogos, IA na prática e Path of Exile 2 ao vivo.", "Making-of my games, AI in practice and Path of Exile 2 live.") + "</p></div>" +
    '<div class="videos" id="yt-videos">' + videosInner(yt) + "</div>" +
    '<div class="channel-row">' +
    '<a class="channel yt-ch" href="https://www.youtube.com/@lordd10" target="_blank" rel="noopener">' + icon("youtube") + "<span><b>YouTube</b><small>@lordd10</small></span></a>" +
    '<a class="channel tw-ch" href="https://www.twitch.tv/lordd10" target="_blank" rel="noopener">' + icon("twitch") + '<span><b>Twitch</b><small id="twitch-line">' + t("lordd10 · ver canal", "lordd10 · see channel") + "</small></span></a>" +
    '<a class="channel poe-ch" href="' + EXTRA_LINKS[2].url + '" target="_blank" rel="noopener">' + icon("game") + "<span><b>Path of Exile</b><small>" + EXTRA_LINKS[2].handle + "</small></span></a>" +
    "</div></section>";

  const github =
    '<section id="github" class="section"><div class="section-head"><p class="kicker">06</p><h2>GitHub</h2>' +
    '<p class="section-sub">' + t("Números puxados da API do GitHub no build de ", "Numbers pulled from the GitHub API at build time, ") + fmtDate(d.fetchedAt) + ".</p></div>" +
    '<div class="gh">' +
    '<div class="stats">' +
    '<div class="stat"><b data-count="' + gh.publicRepos + '">' + gh.publicRepos + "</b><span>" + t("repos públicos", "public repos") + "</span></div>" +
    '<div class="stat"><b data-count="' + years + '">' + years + "</b><span>" + t("anos no GitHub", "years on GitHub") + "</span></div>" +
    '<div class="stat"><b data-count="' + gh.stars + '">' + gh.stars + "</b><span>" + t("estrelas", "stars") + "</span></div>" +
    '<div class="stat"><b data-count="' + gh.followers + '">' + gh.followers + "</b><span>" + t("seguidores", "followers") + "</span></div>" +
    "</div>" +
    '<div class="langs"><p class="langs-title">' + t("Linguagens por repo", "Languages by repo") + '</p><div class="lang-bar" role="img" aria-label="' + esc(gh.languages.map(([n, c]) => n + " " + c).join(", ")) + '">' +
    gh.languages.map(([n, c]) => '<span style="flex:' + c + ";background:" + (LANG_COLORS[n as string] ?? "#888") + '"></span>').join("") + "</div>" +
    '<ul class="lang-list">' + gh.languages.map(([n, c]) => '<li><i style="background:' + (LANG_COLORS[n as string] ?? "#888") + '"></i>' + esc(n as string) + " <span class=\"muted\">" + Math.round(((c as number) / totalLang) * 100) + "%</span></li>").join("") + "</ul></div>" +
    '<div class="activity"><p class="langs-title">' + t("Atividade recente", "Recent activity") + ' <span class="live-chip" id="gh-live" hidden>' + t("ao vivo", "live") + '</span></p><ol id="gh-activity">' + activityItems(((gh as { activity?: Activity[] }).activity ?? [])) + "</ol></div>" +
    '<div class="recent"><p class="langs-title">' + t("Mexi recentemente", "Recently pushed") + "</p>" +
    '<div id="gh-recent">' + repoItems(gh.recent) + "</div>" +
    '<a class="more" href="https://github.com/eduardotai?tab=repositories" target="_blank" rel="noopener">' + t("Ver todos no GitHub", "See all on GitHub") + " " + icon("arrow") + "</a></div>" +
    "</div></section>";

  const about =
    '<section id="sobre" class="section"><div class="section-head"><p class="kicker">07</p><h2>' + t("Sobre mim", "About me") + "</h2></div>" +
    '<div class="about">' + ABOUT.map((a) => '<div class="about-item">' + icon(a.icon, "ico big") + "<h3>" + t(a.title) + "</h3><p>" + t(a.body) + "</p></div>").join("") + "</div></section>";

  const footer =
    '<footer class="footer"><h2>' + t("Bora conversar?", "Let's talk?") + "</h2>" +
    '<a class="mail" href="mailto:' + PERSON.email + '">' + PERSON.email + "</a>" +
    '<div class="socials compact">' + SOCIALS.filter((s) => s.id !== "email").map(socialBtn).join("") + "</div>" +
    '<p><button class="term-btn" id="open-term">&gt;_ ' + t("abrir terminal", "open terminal") + " <kbd>" + "&#96;" + "</kbd></button></p>" +
    '<p class="muted small">© ' + new Date(d.fetchedAt).getUTCFullYear() + " " + PERSON.fullName + " · " + t("Feito com IA, no Rio.", "Built with AI, in Rio.") + "</p></footer>";

  const palette =
    '<dialog id="palette" aria-label="Busca rápida"><div class="pal-box"><div class="pal-input">' + icon("search") +
    '<input id="pal-q" type="text" placeholder="Buscar link, projeto ou seção…" data-en-ph="Search a link, project or section…" aria-label="Buscar" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>' +
    '<ul id="pal-list" role="listbox" aria-label="Resultados"></ul></div></dialog>';

  const planetCard = '<dialog id="planet-card" aria-labelledby="pc-title"><button class="dlg-close" id="pc-close" aria-label="Fechar" data-en-label="Close">×</button><div id="pc-body"></div></dialog>';
  const terminal =
    '<dialog id="terminal" aria-label="Terminal"><div class="term-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="term-title">eduardo@orbits: ~</span><button class="dlg-close" id="term-close" aria-label="Fechar terminal" data-en-label="Close terminal">×</button></div>' +
    '<div class="term-out" id="term-out" role="log" aria-live="polite"></div>' +
    '<form class="term-line" id="term-form"><label for="term-in" class="prompt">visitante@orbits:~$</label><input id="term-in" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"></form></dialog>';
  return nav + '<main id="main">' + hero + solar + projects + orbits + videos + xFeed + github + about + "</main>" + footer + palette + planetCard + terminal;
}

/** Everything the command palette can jump to. */
export function paletteItems(): { label: string; hint: string; url: string; group: string }[] {
  return [
    { label: "Terminal", hint: "modo hacker", url: "terminal:", group: "Modo" },
    ...SOCIALS.map((s) => ({ label: s.label, hint: s.handle, url: s.url, group: "Links" })),
    ...EXTRA_LINKS.map((s) => ({ label: s.label, hint: s.handle, url: s.url, group: "Links" })),
    ...PROJECTS.flatMap((p) => [
      ...(p.url ? [{ label: p.name, hint: p.url.replace("https://", ""), url: p.url, group: "Projetos" }] : []),
      ...(p.repo ? [{ label: p.name + " · código", hint: p.repo.replace("https://", ""), url: p.repo, group: "Código" }] : []),
    ]),
    ...[["Sistema solar", "#orbita"], ["Projetos", "#projetos"], ["Orbits", "#orbits"], ["Vídeos & lives", "#videos"], ["X ao vivo", "#x"], ["GitHub stats", "#github"], ["Sobre mim", "#sobre"]].map(([l, u]) => ({ label: l, hint: "seção", url: u, group: "Seções" })),
  ];
}
