// Topic filter for the "X ao vivo" feed. Shared by the Node server and the browser bundle.
// Rule: keep a post if it matches at least one "allow" term and no "block" term.

/** @param {string} s */
export function normalize(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** @param {string} text */
function stripNoise(text) {
  return text.replace(/https?:\/\/\S+/g, " ").replace(/@\w+/g, " ");
}

/**
 * @param {string} hay normalized text
 * @param {string} term normalized term; whole word, or word prefix when it ends with "*"
 */
function hasTerm(hay, term) {
  const prefix = term.endsWith("*");
  const flags = /[A-Z]/.test(term) ? "" : "i";
  const esc = term.replace(/\*$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp("(^|[^a-zA-Z0-9])" + esc + (prefix ? "" : "(?![a-zA-Z0-9])"), flags).test(hay);
}

/**
 * @param {string} text
 * @param {{allow: string[], block: string[], minLength?: number}} cfg
 * @returns {{keep: boolean, hits: string[], blocked: string[]}}
 */
export function classify(text, cfg) {
  // accents removed, case kept: lowercase terms match case-insensitively, UPPERCASE terms exactly
  const hay = stripNoise(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/#/g, " ");
  const prep = (t) => (/[A-Z]/.test(t) ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : normalize(t));
  const blocked = cfg.block.map(prep).filter((t) => hasTerm(hay, t));
  const hits = cfg.allow.map(prep).filter((t) => hasTerm(hay, t));
  const longEnough = hay.trim().length >= (cfg.minLength ?? 0);
  return { keep: longEnough && hits.length > 0 && blocked.length === 0, hits, blocked };
}

/**
 * @template {{text: string, created_at?: string}} T
 * @param {T[]} posts
 * @param {{allow: string[], block: string[], minLength?: number, max?: number}} cfg
 * @returns {T[]}
 */
export function filterTech(posts, cfg) {
  return posts
    .filter((p) => classify(p.text, cfg).keep)
    .sort((a, b) => Date.parse(b.created_at ?? "0") - Date.parse(a.created_at ?? "0"))
    .slice(0, Math.min(Math.max(cfg.max ?? 5, 3), 5));
}
