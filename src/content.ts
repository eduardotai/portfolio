// All facts on the page live here. Keep them verifiable; no invented numbers.
export type L = { pt: string; en: string };

export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  url: string;
  icon: string;
}

export const PERSON = {
  name: "Eduardo Tai",
  fullName: "Eduardo Tai de Salles Rodrigues",
  email: "eduardotaidsr@gmail.com",
  location: "Rio de Janeiro, Brasil",
};

export const SOCIALS: SocialLink[] = [
  { id: "github", label: "GitHub", handle: "eduardotai", url: "https://github.com/eduardotai", icon: "github" },
  { id: "youtube", label: "YouTube", handle: "@lordd10", url: "https://www.youtube.com/@lordd10", icon: "youtube" },
  { id: "twitch", label: "Twitch", handle: "lordd10", url: "https://www.twitch.tv/lordd10", icon: "twitch" },
  { id: "x", label: "X", handle: "@taisalless", url: "https://x.com/taisalless", icon: "x" },
  { id: "linkedin", label: "LinkedIn", handle: "Eduardo Tai", url: "https://www.linkedin.com/in/eduardo-tai-de-salles-rodrigues-9389451a7", icon: "linkedin" },
  { id: "email", label: "E-mail", handle: "eduardotaidsr@gmail.com", url: "mailto:eduardotaidsr@gmail.com", icon: "gmail" },
];

export const EXTRA_LINKS: SocialLink[] = [
  { id: "orbit-x", label: "Orbit Signal no X", handle: "@orbitsignalx", url: "https://x.com/orbitsignalx", icon: "x" },
  { id: "orbit-yt", label: "Orbit Signal no YouTube", handle: "@OrbitSignalX", url: "https://www.youtube.com/@OrbitSignalX", icon: "youtube" },
  { id: "poe", label: "Path of Exile", handle: "lordd10#7908", url: "https://www.pathofexile.com/account/view-profile/lordd10-7908", icon: "game" },
];

export interface Project {
  id: string;
  name: string;
  kind: L;
  blurb: L;
  tags: string[];
  url?: string;
  repo?: string;
  accent: string;
  featured?: boolean;
}

export const PROJECTS: Project[] = [
  {
    id: "physics", name: "Physics Playground", featured: true, accent: "#5eead4",
    kind: { pt: "Educação · Orbits", en: "Education · Orbits" },
    blurb: {
      pt: "Física que dá pra tocar: primeiro tu brinca com a simulação, depois vê por que mexeu, e só então a matemática sai dos teus números. Curso de matemática, 2.752 problemas resolvidos e provas reais.",
      en: "Physics you can touch: play with a live simulation, see why it moved, then build the math from your own numbers. Companion math course, 2,752 worked problems and real exams.",
    },
    tags: ["Simulações", "PT/EN", "Pro"], url: "https://physicsplayground.com.br",
  },
  {
    id: "neon", name: "Neon Idle", featured: true, accent: "#f472b6",
    kind: { pt: "Jogo · Godot 4", en: "Game · Godot 4" },
    blurb: {
      pt: "Action-idle cyberpunk 2D: um androide colecionável luta sozinho enquanto tu cuida de equipamento, forja, árvores de talento, prestígio e guildas. Roda no navegador e no PC.",
      en: "2D cyberpunk action-idle: a collectible android fights on its own while you manage gear, forge, talent trees, prestige and guilds. Plays in the browser and on PC.",
    },
    tags: ["Godot", "Web", "PC"], url: "https://neon-idle.pages.dev",
  },
  {
    id: "ttbr", name: "TTBR", featured: true, accent: "#fbbf24",
    kind: { pt: "Sim racing · Desktop", en: "Sim racing · Desktop" },
    blurb: {
      pt: "Treinador de sim racing em português para pilotos brasileiros. Cuido do go-to-market: campanhas, site e colocar o produto na frente das pessoas.",
      en: "A Portuguese-language sim racing coach for Brazilian drivers. I handle go-to-market: campaigns, the live site and getting it in front of people.",
    },
    tags: ["iRacing", "Coach", "Windows"], url: "https://ttbr-nine.vercel.app", repo: "https://github.com/eduardotai/ttbr-releases",
  },
  {
    id: "instscreen", name: "instScreen", accent: "#60a5fa",
    kind: { pt: "Open source · Rust", en: "Open source · Rust" },
    blurb: {
      pt: "Compartilhe tela, áudio e voz com amigos por um link. P2P, cifrado, grátis e de código aberto. App Windows em Rust + navegador.",
      en: "Share screen, audio and voice with friends through a link. P2P, encrypted, free and open source. Rust Windows app + browser.",
    },
    tags: ["Rust", "WebRTC", "P2P"], url: "https://instscreen.com.br", repo: "https://github.com/eduardotai/instscreen",
  },
  {
    id: "htcwai", name: "How To Code With AI", accent: "#a78bfa",
    kind: { pt: "Guias · PT/EN", en: "Guides · PT/EN" },
    blurb: {
      pt: "Site bilíngue de guias práticos e resumos sobre programar com IA, para iniciantes e devs experientes.",
      en: "Bilingual site of practical guides and summaries on coding with AI, for beginners and experienced developers.",
    },
    tags: ["IA", "Guias"], url: "https://howtocodewithai.app", repo: "https://github.com/eduardotai/howtocodewithai-app",
  },
  {
    id: "rundb", name: "RunDB", accent: "#34d399",
    kind: { pt: "Comunidade · Games", en: "Community · Games" },
    blurb: {
      pt: "Banco comunitário de desempenho de jogos de PC: relatos com hardware real, FPS, configurações e compatibilidade.",
      en: "Community PC game performance database: real hardware reports, FPS data, settings and compatibility.",
    },
    tags: ["Next.js", "Supabase"], url: "https://rundb-ten.vercel.app", repo: "https://github.com/eduardotai/rundb",
  },
  {
    id: "burnboard", name: "Burnboard", accent: "#fb923c",
    kind: { pt: "Ferramenta dev · npm", en: "Dev tool · npm" },
    blurb: {
      pt: "Painel local-first de uso de tokens e custo equivalente de API entre agentes de código (Claude Code, Codex, Cursor, Grok). npx burnboard.",
      en: "Local-first dashboard of token usage and API-equivalent cost across coding agents (Claude Code, Codex, Cursor, Grok). npx burnboard.",
    },
    tags: ["CLI", "Local-first"], repo: "https://github.com/eduardotai/claude-usage-dashboard",
  },
  {
    id: "fisica-enem", name: "Física ENEM", accent: "#22d3ee",
    kind: { pt: "Newsletter · Orbits", en: "Newsletter · Orbits" },
    blurb: {
      pt: "Revisão de Física para o ENEM, grátis: o que mais cai, com simulações.",
      en: "Free physics review for Brazil's ENEM exam: what shows up most, with simulations.",
    },
    tags: ["ENEM", "Grátis"], url: "https://fisica-enem-30.vercel.app",
  },
  {
    id: "penduricalho", name: "Penduricalho", accent: "#e879f9",
    kind: { pt: "Jogo · Web", en: "Game · Web" },
    blurb: {
      pt: "Clicker idle de pêndulo com física de verdade, feito com Vite, React e Matter.js.",
      en: "Physics-based idle pendulum clicker built with Vite, React and Matter.js.",
    },
    tags: ["Matter.js", "React"], url: "https://penduricalho.vercel.app", repo: "https://github.com/eduardotai/penduricalho",
  },
  {
    id: "setupforge", name: "SetupForge", accent: "#f87171",
    kind: { pt: "Sim racing", en: "Sim racing" },
    blurb: {
      pt: "O ProtonDB do sim racing brasileiro: setups comprovados + coach de IA em português.",
      en: "The ProtonDB of Brazilian sim racing: proven setups plus an AI coach in Portuguese.",
    },
    tags: ["Setups", "IA"], repo: "https://github.com/eduardotai/setupforge",
  },
  {
    id: "economizaia", name: "EconomizaIA", accent: "#4ade80",
    kind: { pt: "Fintech · Local-first", en: "Fintech · Local-first" },
    blurb: {
      pt: "App local-first em Next.js para simulação e análise fiscal, com processamento no navegador.",
      en: "Local-first Next.js app for tax simulation and analysis, processed in the browser.",
    },
    tags: ["Next.js", "Privacidade"], repo: "https://github.com/eduardotai/economizaia-local",
  },
  {
    id: "advsystem", name: "AdvSystem", accent: "#94a3b8",
    kind: { pt: "Privado · PWA", en: "Private · PWA" },
    blurb: {
      pt: "Sistema offline-first (PWA) de gestão de clientes e processos para um escritório de advocacia. Código fechado.",
      en: "Offline-first PWA for client and case management at a law firm. Closed source.",
    },
    tags: ["PWA", "Offline-first"],
  },
  {
    id: "madebybots", name: "MadeByBots", accent: "#c084fc",
    kind: { pt: "Bots · Vitrine", en: "Bots · Showcase" },
    blurb: {
      pt: "Vitrine de produtos feitos por bots (antes BuiltByBots).",
      en: "A showcase of products made by bots (formerly BuiltByBots).",
    },
    tags: ["Bots"],
  },
];

export const ORBITS = {
  blurb: {
    pt: "Orbits é a minha empresa, tocada em boa parte por agentes de IA. Debaixo dela: o Physics Playground, o canal Orbit Signal, a newsletter Física ENEM e a conta automatizada @orbitsignalx, que cobre SpaceX, foguetes e IA.",
    en: "Orbits is my company, run largely by AI agents. Under it: Physics Playground, the Orbit Signal channel, the Física ENEM newsletter and the automated @orbitsignalx account covering SpaceX, rockets and AI.",
  } as L,
};

export const ABOUT: { title: L; body: L; icon: string }[] = [
  {
    icon: "spark",
    title: { pt: "Construo com IA", en: "I build with AI" },
    body: {
      pt: "Cursor, Grok e Claude são minhas ferramentas de todo dia pra desenhar, construir e testar o que eu lanço. Uso IA pesado, diariamente, desde janeiro de 2023. Autodidata, trabalho remoto.",
      en: "Cursor, Grok and Claude are my everyday tools to design, build and check what I ship. I've used AI heavily, every day, since January 2023. Self-taught, remote only.",
    },
  },
  {
    icon: "wheel",
    title: { pt: "Sim racer", en: "Sim racer" },
    body: {
      pt: "iRacing com volante Cammus C5 e pedais CP5, presos na mesa com um suporte que meu pai fez. Daí nasceram o TTBR e o SetupForge.",
      en: "iRacing on a Cammus C5 wheel and CP5 pedals, clamped to my desk with a mount my dad made. That's where TTBR and SetupForge came from.",
    },
  },
  {
    icon: "rocket",
    title: { pt: "Foguetes, robôs e games", en: "Rockets, robots and games" },
    body: {
      pt: "Acompanho SpaceX, Starship, Tesla, Optimus e tudo de IA. Jogo Path of Exile 2 e faço live na Twitch. Fã de Metal Gear Solid.",
      en: "I follow SpaceX, Starship, Tesla, Optimus and everything AI. I play Path of Exile 2 and stream on Twitch. Metal Gear Solid fan.",
    },
  },
];
