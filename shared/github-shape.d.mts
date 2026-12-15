export const GH_USER: string;
export function shapeRepos(repos: any[]): { recent: { name: string; description: string | null; url: string; homepage: string | null; language: string | null; stars: number; pushedAt: string }[] };
export function shapeEvents(events: any[]): { kind: string; repo: string; url: string; text: string; date: string; head?: string }[];
