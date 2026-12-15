// Solar system of projects: static fallback is prerendered; the 3D scene loads lazily when useful.
import { PROJECTS } from "./content.ts";
import { planetCardBody } from "./render.ts";
import { applyLang } from "./i18n.ts";

export function openProject(id: string) {
  const p = PROJECTS.find((x) => x.id === id);
  const dlg = document.getElementById("planet-card") as HTMLDialogElement | null;
  if (!p || !dlg) return;
  const body = document.getElementById("pc-body")!;
  body.innerHTML = planetCardBody(p);
  applyLang(body);
  dlg.style.setProperty("--accent", p.accent);
  if (!dlg.open) dlg.showModal();
  (body.querySelector("a") as HTMLElement | null)?.focus();
}

/** Why the 3D scene should not load here (null = fine). Exported for tests. */
export function no3dReason(): string | null {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "reduced-motion";
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return "save-data";
  const coarse = matchMedia("(pointer: coarse)").matches;
  if (coarse && ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2)) return "low-end";
  try {
    const c = document.createElement("canvas");
    if (!(c.getContext("webgl2") || c.getContext("webgl"))) return "no-webgl";
  } catch { return "no-webgl"; }
  if (new URLSearchParams(location.search).has("no3d")) return "forced";
  return null;
}

export function initSolar() {
  const root = document.getElementById("solar");
  if (!root) return;
  root.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-project]");
    if (b) openProject(b.dataset.project!);
  });
  const dlg = document.getElementById("planet-card") as HTMLDialogElement;
  document.getElementById("pc-close")!.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  const reason = no3dReason();
  root.dataset.mode = reason ? "static:" + reason : "pending";
  if (reason) return;
  let started = false;
  const io = new IntersectionObserver((entries) => {
    if (started || !entries.some((en) => en.isIntersecting)) return;
    started = true;
    io.disconnect();
    const go = () => import("./solar3d.ts").then((m) => m.mount(root, openProject)).then(() => { root.dataset.mode = "3d"; }).catch((err) => {
      console.warn("solar 3d failed, keeping static", err);
      root.dataset.mode = "static:error";
    });
    "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 300);
  }, { rootMargin: "150px 0px" });
  io.observe(root);
}
