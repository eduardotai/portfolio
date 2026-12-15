// PT/EN switching for prerendered and runtime-rendered HTML.
export type Lang = "pt" | "en";
const ATTRS = [["aria-label", "enLabel", "ptLabel"], ["placeholder", "enPh", "ptPh"], ["alt", "enAlt", "ptAlt"]] as const;

export function lang(): Lang {
  return document.documentElement.lang === "en" ? "en" : "pt";
}

/** Apply the current (or given) language to every translatable node under root. */
export function applyLang(root: ParentNode = document, l: Lang = lang()) {
  root.querySelectorAll<HTMLElement>("[data-en]").forEach((el) => {
    if (el.dataset.pt === undefined) el.dataset.pt = el.textContent ?? "";
    el.textContent = l === "en" ? el.dataset.en! : el.dataset.pt;
  });
  for (const [attr, en, pt] of ATTRS) {
    const sel = "[data-" + en.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()) + "]";
    root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (el.dataset[pt] === undefined) el.dataset[pt] = el.getAttribute(attr) ?? "";
      el.setAttribute(attr, l === "en" ? el.dataset[en]! : el.dataset[pt]!);
    });
  }
}

const listeners: ((l: Lang) => void)[] = [];
export function onLang(fn: (l: Lang) => void) { listeners.push(fn); }

export function setLang(l: Lang) {
  document.documentElement.lang = l === "pt" ? "pt-BR" : "en";
  applyLang(document, l);
  const code = document.getElementById("lang-code");
  if (code) code.textContent = l === "pt" ? "EN" : "PT";
  try { localStorage.setItem("lang", l); } catch { /* private mode: not remembered */ }
  listeners.forEach((fn) => fn(l));
}

/** Pick PT or EN text for strings built in TS. */
export const tr = (pt: string, en: string) => (lang() === "en" ? en : pt);

/** Set a translatable text on a node so later toggles keep working. */
export function setText(el: HTMLElement, pt: string, en: string) {
  el.dataset.pt = pt;
  el.dataset.en = en;
  el.textContent = lang() === "en" ? en : pt;
}
