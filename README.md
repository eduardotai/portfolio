# Eduardo Tai · portfolio

Site pessoal de Eduardo Tai de Salles Rodrigues: quem sou, todos os links (GitHub, YouTube, Twitch, X, LinkedIn, e-mail), projetos com link direto, Orbits, vídeos, números do GitHub e um pouco sobre mim. PT-BR com botão EN.

## Build

```bash
npm ci
npm run build          # busca dados (GitHub API + RSS do YouTube), typecheck, vite build
npm run build:offline  # mesmo build usando os dados já commitados em src/data/generated.json
```

- **Comando de build:** `npm run build`
- **Pasta de saída:** `dist/` (HTML/CSS/JS estático puro; serve em qualquer host estático)
- Node >= 20. `GITHUB_TOKEN` é opcional (só aumenta o limite da API do GitHub).
- Se a rede falhar no build, `fetch-data` mantém os dados commitados e o build segue.

## Checagens

```bash
npm run preview                                   # http://localhost:4173
python3 scripts/shots.py http://localhost:4173/ ./shots   # screenshots + teste de interação (Playwright)
npm run check                                     # todos os links externos do dist respondem 2xx/3xx
```

LinkedIn (999) e Path of Exile (403, Cloudflare) bloqueiam robôs; o checker marca como `blocked`, não como falha.

## Como funciona

- `src/content.ts`: todos os textos e links (fonte única dos fatos).
- `src/render.ts`: gera o HTML da página no build (plugin em `vite.config.ts`), então o conteúdo chega pronto sem JS.
- `src/main.ts`: interatividade (fundo orbital em canvas, troca PT/EN, paleta `Ctrl+K`, tilt nos cards, embed leve do YouTube, status ao vivo da Twitch via decapi.me sem chave).
- `src/sky.ts`: fundo animado; respeita `prefers-reduced-motion` e pausa com a aba escondida.
- `scripts/fetch-data.mjs`: dados do GitHub e últimos vídeos do YouTube → `src/data/generated.json` + `public/avatar.jpg`.

## Ao publicar

As meta tags `og:image` usam caminho relativo (`/og.png`). Depois de escolher o domínio, troque por URL absoluta em `index.html` para a prévia funcionar em todas as redes.
