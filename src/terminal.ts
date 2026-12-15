// Hidden terminal: opened with the backtick key, by typing "sudo", from the Ctrl+K palette or the footer.
import { EXTRA_LINKS, PROJECTS, SOCIALS } from "./content.ts";
import { lang, setLang, tr } from "./i18n.ts";
import { state } from "./live.ts";

const dlg = () => document.getElementById("terminal") as HTMLDialogElement;
const out = () => document.getElementById("term-out") as HTMLDivElement;
const input = () => document.getElementById("term-in") as HTMLInputElement;
const history: string[] = [];
let hIdx = 0;
let greeted = false;

function print(text: string, cls = "") {
  const pre = document.createElement("pre");
  pre.className = "tl " + cls;
  pre.textContent = text;
  out().append(pre);
  out().scrollTop = out().scrollHeight;
}
function printLink(label: string, url: string) {
  const a = document.createElement("a");
  a.href = url;
  a.textContent = label;
  if (!url.startsWith("mailto:")) { a.target = "_blank"; a.rel = "noopener"; }
  const row = document.createElement("div");
  row.className = "tl";
  row.append("  → ", a);
  out().append(row);
}

const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - s.length));

type Cmd = { pt: string; en: string; run: (args: string[]) => void | Promise<void>; hidden?: boolean };
const cmds: Record<string, Cmd> = {
  help: {
    pt: "lista os comandos", en: "list commands",
    run: () => {
      print(tr("Comandos:", "Commands:"));
      for (const [name, c] of Object.entries(cmds)) if (!c.hidden) print("  " + pad(name, 14) + tr(c.pt, c.en));
      print(tr("Dica: ↑/↓ histórico, Tab completa, Esc fecha. Tem easter eggs escondidos.", "Tip: ↑/↓ history, Tab completes, Esc closes. There are hidden easter eggs."), "dim");
    },
  },
  whoami: {
    pt: "quem é o Eduardo", en: "who is Eduardo",
    run: () => print(tr(
      "Eduardo Tai · Rio de Janeiro\nConstruo produtos com IA (Cursor, Grok, Claude) desde 2023.\nSim racer no iRacing, streamer (lordd10) e fundador da Orbits.",
      "Eduardo Tai · Rio de Janeiro\nI build products with AI (Cursor, Grok, Claude) since 2023.\nSim racer on iRacing, streamer (lordd10) and founder of Orbits.")),
  },
  projetos: {
    pt: "lista os projetos (open <nome> abre)", en: "list projects (open <name> opens one)",
    run: () => {
      for (const p of PROJECTS) print("  " + pad(p.id, 14) + p.name + " · " + (lang() === "en" ? p.kind.en : p.kind.pt));
      print(tr("Use: open <id>  (ex.: open neon)", "Use: open <id>  (e.g. open neon)"), "dim");
    },
  },
  links: {
    pt: "todos os links", en: "all links",
    run: () => [...SOCIALS, ...EXTRA_LINKS].forEach((s) => printLink(s.label + " · " + s.handle, s.url)),
  },
  stream: {
    pt: "status ao vivo (Twitch/YouTube)", en: "live status (Twitch/YouTube)",
    run: () => {
      const { twitch, youtube } = state.live;
      print("Twitch  lordd10   " + (twitch.live ? "● " + tr("AO VIVO", "LIVE") + (twitch.title ? " · " + twitch.title : "") : "○ offline"), twitch.live ? "ok" : "dim");
      print("YouTube @lordd10  " + (youtube.live ? "● " + tr("AO VIVO", "LIVE") + (youtube.title ? " · " + youtube.title : "") : "○ offline"), youtube.live ? "ok" : "dim");
      printLink("twitch.tv/lordd10", "https://www.twitch.tv/lordd10");
    },
  },
  github: {
    pt: "repos mexidos recentemente", en: "recently pushed repos",
    run: () => {
      const repos = state.repos.length ? state.repos : [];
      if (!repos.length) { printLink("github.com/eduardotai", "https://github.com/eduardotai"); return; }
      for (const r of repos) print("  " + pad(r.name, 26) + (r.language ?? "") + "  " + new Date(r.pushedAt).toLocaleDateString(lang() === "en" ? "en-US" : "pt-BR"));
      printLink("github.com/eduardotai", "https://github.com/eduardotai");
    },
  },
  videos: {
    pt: "últimos vídeos do YouTube", en: "latest YouTube videos",
    run: () => state.videos.slice(0, 4).forEach((v) => printLink(v.title, "https://www.youtube.com/watch?v=" + v.id)),
  },
  x: {
    pt: "posts de tecnologia no X", en: "tech posts on X",
    run: () => state.posts.slice(0, 5).forEach((p) => printLink(p.text.replace(/\s+/g, " ").slice(0, 90), p.url)),
  },
  open: {
    pt: "abre um projeto ou link", en: "open a project or link",
    run: ([name]) => {
      const q = (name ?? "").toLowerCase();
      const hit = PROJECTS.find((p) => p.id === q || p.name.toLowerCase().startsWith(q)) ;
      const link = [...SOCIALS, ...EXTRA_LINKS].find((s) => s.id === q || s.label.toLowerCase().startsWith(q));
      const url = hit ? hit.url ?? hit.repo : link?.url;
      if (!q || !url) { print(tr("Não achei: ", "Not found: ") + (name ?? "") + tr(". Tente: projetos", ". Try: projects"), "err"); return; }
      print(tr("Abrindo ", "Opening ") + url + " …", "ok");
      window.open(url, "_blank", "noopener");
    },
  },
  lang: {
    pt: "troca idioma: lang pt | lang en", en: "switch language: lang pt | lang en",
    run: ([l]) => {
      if (l !== "pt" && l !== "en") { print("lang pt | lang en", "err"); return; }
      setLang(l);
      print(l === "en" ? "Language: English" : "Idioma: português", "ok");
    },
  },
  clear: { pt: "limpa a tela", en: "clear the screen", run: () => out().replaceChildren() },
  exit: { pt: "fecha o terminal", en: "close the terminal", run: () => dlg().close() },
  // easter eggs
  sudo: {
    pt: "", en: "", hidden: true,
    run: (args) => print(args.length
      ? tr("[sudo] senha para visitante: ********\nvisitante não está no arquivo sudoers. Este incidente será reportado ao Grok. 😄", "[sudo] password for guest: ********\nguest is not in the sudoers file. This incident will be reported to Grok. 😄")
      : tr("Você já está no modo secreto. 😎 Digite help.", "You're already in secret mode. 😎 Type help."), args.length ? "err" : "ok"),
  },
  starship: {
    pt: "", en: "", hidden: true,
    run: async () => {
      for (const n of ["T-3", "T-2", "T-1"]) { print(n, "dim"); await new Promise((r) => setTimeout(r, 450)); }
      print("        /\\\n       /  \\\n      |SPAC|\n      | EX |\n      |    |\n     /|____|\\\n       ''''\n      ((  ))\n     ((    ))\n", "ok");
      print(tr("Liftoff! A torre pegou o booster. 🗼", "Liftoff! The tower caught the booster. 🗼"), "ok");
    },
  },
  coffee: {
    pt: "", en: "", hidden: true,
    run: () => print("   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   '----'\n" + tr("Café passado. Bora codar. ☕", "Coffee's ready. Let's code. ☕")),
  },
  grok: { pt: "", en: "", hidden: true, run: () => print(tr("Grok diz: 42. Agora qual era a pergunta?", "Grok says: 42. Now what was the question?"), "ok") },
  vim: { pt: "", en: "", hidden: true, run: () => print(tr("Entrou no vim? Boa sorte pra sair. (dica: :q!)", "Opened vim? Good luck getting out. (hint: :q!)"), "dim") },
  ls: { pt: "", en: "", hidden: true, run: () => print("projetos/  videos/  github/  sim-racing/  segredos.txt") },
  "cat": { pt: "", en: "", hidden: true, run: ([file]) => print(file === "segredos.txt" ? tr("Segredo: o tempo de volta é sempre 0,1 s mais rápido na tua cabeça. 🏁", "Secret: your lap time is always 0.1 s faster in your head. 🏁") : "cat: " + (file ?? "") + tr(": arquivo não encontrado", ": no such file"), file === "segredos.txt" ? "ok" : "err") },
  iracing: { pt: "", en: "", hidden: true, run: () => print(tr("Volante Cammus C5, pedais CP5, suporte feito pelo meu pai. Box, box! 🏎️", "Cammus C5 wheel, CP5 pedals, a mount my dad made. Box, box! 🏎️"), "ok") },
};
const aliases: Record<string, string> = { projects: "projetos", "?": "help", ajuda: "help", live: "stream", sair: "exit", limpar: "clear", cls: "clear", eu: "whoami", cafe: "coffee", launch: "starship", posts: "x" };

export async function runCommand(line: string) {
  const [raw, ...args] = line.trim().split(/\s+/);
  if (!raw) return;
  print((document.querySelector(".prompt")?.textContent ?? "$") + " " + line, "cmd");
  const name = aliases[raw.toLowerCase()] ?? raw.toLowerCase();
  const c = cmds[name];
  if (!c) { print(tr("comando não encontrado: ", "command not found: ") + raw + tr(" (digite help)", " (type help)"), "err"); return; }
  await c.run(args);
}

export function openTerminal() {
  const d = dlg();
  if (d.open) return;
  d.showModal();
  if (!greeted) {
    greeted = true;
    print(tr("Bem-vindo ao terminal da Orbits. Digite help.", "Welcome to the Orbits terminal. Type help."), "ok");
  }
  input().focus();
}

export function initTerminal() {
  const d = dlg();
  const inp = input();
  document.getElementById("term-form")!.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = inp.value;
    inp.value = "";
    if (v.trim()) { history.push(v); hIdx = history.length; }
    await runCommand(v);
  });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && history.length) { e.preventDefault(); hIdx = Math.max(0, hIdx - 1); inp.value = history[hIdx]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); inp.value = history[hIdx] ?? ""; }
    else if (e.key === "Tab") {
      e.preventDefault();
      const names = [...Object.keys(cmds).filter((k) => !cmds[k].hidden), ...Object.keys(aliases)];
      const m = names.filter((n) => n.startsWith(inp.value.toLowerCase()));
      if (m.length === 1) inp.value = m[0] + " ";
      else if (m.length > 1) print(m.join("  "), "dim");
    }
  });
  // focus stays inside: the modal dialog makes the page inert; the close button and input are the only stops
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  document.getElementById("term-close")!.addEventListener("click", () => d.close());
  document.getElementById("open-term")?.addEventListener("click", openTerminal);

  let typed = "";
  addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "`" || e.code === "Backquote") { e.preventDefault(); openTerminal(); return; }
    if (e.key.length === 1) {
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed === "sudo") { typed = ""; openTerminal(); }
    }
  });
}
