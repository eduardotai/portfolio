import "./style.css";
import { paletteItems } from "./render.ts";
import { startSky } from "./sky.ts";
import { applyLang, lang, setLang } from "./i18n.ts";
import { initTerminal, openTerminal } from "./terminal.ts";
import { initSolar } from "./solar.ts";
import { startLive, state } from "./live.ts";
import data from "./data/generated.json" with { type: "json" };
import xCurated from "./data/x-curated.json" with { type: "json" };
import { techPosts } from "./render.ts";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;

/* ---------- Orbital background ---------- */
const canvas = document.getElementById("sky") as HTMLCanvasElement | null;
if (canvas) startSky(canvas, reduced);

/* ---------- Language toggle (PT <-> EN) ---------- */
document.getElementById("lang")!.addEventListener("click", () => setLang(lang() === "en" ? "pt" : "en"));
let saved: string | null = null;
try { saved = localStorage.getItem("lang"); } catch { /* ignore */ }
if (saved === "en" || (!saved && !navigator.language.toLowerCase().startsWith("pt"))) setLang("en");
else applyLang();

/* ---------- Cursor glow + card tilt ---------- */
if (finePointer && !reduced) {
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.append(glow);
  addEventListener("pointermove", (e) => {
    glow.style.transform = "translate(" + (e.clientX - 200) + "px," + (e.clientY - 200) + "px)";
  }, { passive: true });

  document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
      card.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
      card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
}

/* ---------- Reveal on scroll ---------- */
if (!reduced && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".section, .card").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
}

/* ---------- YouTube lite embed (delegated: the list is re-rendered by live updates) ---------- */
document.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button.yt");
  if (!b) return;
  const f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + b.dataset.yt + "?autoplay=1&rel=0";
  f.title = b.getAttribute("aria-label") ?? "YouTube";
  f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  b.replaceWith(f);
});

/* ---------- Solar system, terminal, live data ---------- */
initSolar();
initTerminal();
state.repos = data.github.recent;
state.posts = techPosts(xCurated.posts);
const idle = (fn: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500));
idle(() => startLive(data.youtube.lordd10));

/* ---------- Command palette (Ctrl/Cmd+K) ---------- */
const dlg = document.getElementById("palette") as HTMLDialogElement;
const q = document.getElementById("pal-q") as HTMLInputElement;
const list = document.getElementById("pal-list") as HTMLUListElement;
const items = paletteItems();
let active = 0;
let shown = items;

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function renderList() {
  const term = norm(q.value.trim());
  shown = term ? items.filter((i) => norm(i.label + " " + i.hint + " " + i.group).includes(term)) : items;
  active = Math.min(active, Math.max(shown.length - 1, 0));
  list.replaceChildren(...shown.map((it, idx) => {
    const li = document.createElement("li");
    li.role = "option";
    li.id = "pal-" + idx;
    li.setAttribute("aria-selected", String(idx === active));
    li.innerHTML = '<span class="pal-group"></span><span class="pal-label"></span><span class="pal-hint"></span>';
    (li.children[0] as HTMLElement).textContent = it.group;
    (li.children[1] as HTMLElement).textContent = it.label;
    (li.children[2] as HTMLElement).textContent = it.hint;
    li.addEventListener("click", () => go(idx));
    li.addEventListener("pointermove", () => { if (active !== idx) { active = idx; mark(); } });
    return li;
  }));
  if (!shown.length) {
    const li = document.createElement("li");
    li.className = "pal-empty";
    li.textContent = lang() === "en" ? "Nothing found" : "Nada encontrado";
    list.append(li);
  }
  q.setAttribute("aria-activedescendant", shown.length ? "pal-" + active : "");
}
function mark() {
  [...list.children].forEach((c, i) => c.setAttribute("aria-selected", String(i === active)));
  list.children[active]?.scrollIntoView({ block: "nearest" });
  q.setAttribute("aria-activedescendant", "pal-" + active);
}
function go(idx: number) {
  const it = shown[idx];
  if (!it) return;
  dlg.close();
  if (it.url === "terminal:") openTerminal();
  else if (it.url.startsWith("#")) document.querySelector(it.url)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  else if (it.url.startsWith("mailto:")) location.href = it.url;
  else window.open(it.url, "_blank", "noopener");
}
function openPalette() {
  q.value = "";
  active = 0;
  renderList();
  dlg.showModal();
  q.focus();
}
document.getElementById("open-palette")!.addEventListener("click", openPalette);
addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (dlg.open) dlg.close();
    else if (!document.querySelector("dialog[open]")) openPalette();
  } else if (e.key === "/" && !document.querySelector("dialog[open]") && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); openPalette(); }
});
q.addEventListener("input", () => { active = 0; renderList(); });
q.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % Math.max(shown.length, 1); mark(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + shown.length) % Math.max(shown.length, 1); mark(); }
  else if (e.key === "Enter") { e.preventDefault(); go(active); }
});
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
