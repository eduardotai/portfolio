export function normalize(s: string): string;
export function classify(text: string, cfg: { allow: string[]; block: string[]; minLength?: number }): { keep: boolean; hits: string[]; blocked: string[] };
export function filterTech<T extends { text: string; created_at?: string }>(posts: T[], cfg: { allow: string[]; block: string[]; minLength?: number; max?: number }): T[];
