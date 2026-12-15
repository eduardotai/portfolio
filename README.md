# Eduardo Tai · portfolio

Site pessoal de Eduardo Tai de Salles Rodrigues: links (GitHub, YouTube, Twitch, X, LinkedIn, e-mail), sistema solar 3D de projetos, status ao vivo (Twitch + YouTube), vídeos, posts de tecnologia do X, atividade do GitHub e terminal escondido. PT-BR com botão EN.

## Rodar

```bash
npm ci
npm run build      # dados do GitHub + YouTube no build, typecheck, vite build -> dist/
npm start          # servidor Node (sem dependências): serve dist/ + /api/* com cache (PORT, padrão 3000)
```

- **Com servidor (recomendado):** build `npm run build`, start `npm start`. Ativa YouTube ao vivo, RSS do YouTube, GitHub em cache e o feed do X.
- **Só estático:** publique `dist/`. O site funciona: Twitch ao vivo e vídeo mais novo via decapi.me, GitHub direto da API pública, X pela seleção salva. Não detecta live no YouTube (o YouTube bloqueia CORS).
- Variáveis opcionais do servidor (nunca vão pro navegador): `GITHUB_TOKEN` (mais limite + mensagens de commit), `X_BEARER_TOKEN` (X ao vivo).

## Dados ao vivo

| Fonte | Servidor (`/api/*`, cache) | Sem servidor | Se tudo falhar |
|---|---|---|---|
| Twitch ao vivo | decapi.me (60 s) | decapi.me | offline |
| YouTube ao vivo | página `/channel/<id>/live` (60 s) | não detecta | offline |
| Vídeos novos | RSS do canal (2 min) | decapi.me (só o mais novo) | snapshot do build |
| GitHub | API pública (5 min; 2 min com token) | API pública a cada ~6 min | snapshot do build |
| X | X API v2 com `X_BEARER_TOKEN` (5 min) | `src/data/x-curated.json` | idem |

O navegador busca ao abrir e repete a cada 90 s enquanto a aba está visível. O servidor marca o `index.html` com `<meta name="portfolio-api">`; sem essa tag o cliente nem tenta `/api`.

## Filtro do X (só tecnologia)

Edite `config/x-filter.json`: `allow` (precisa casar pelo menos 1), `block` (qualquer um derruba), `max` (3 a 5). Termo em minúsculas ignora maiúsculas; termo com MAIÚSCULAS casa exatamente (`IA` não casa "eu ia"); `*` no fim = começo de palavra.
Atualizar a seleção salva: exporte posts pra um JSON `{ "posts": [{ id, text, created_at }] }` e rode `node scripts/curate-x.mjs arquivo.json` (só os de tecnologia entram no repo).

## Testes

```bash
npm run test:unit                                    # filtro do X, fontes ao vivo (fetch mockado), cache, servidor
npm start & npx vite preview --port 4173 &
python3 tests/e2e.py http://localhost:3000/ ./shots http://localhost:4173/   # navegador: live on/off, terminal, sistema solar, fallbacks
python3 scripts/shots.py http://localhost:3000/ ./shots                       # smoke + screenshots
npm run check                                        # links externos
bash tests/lighthouse.sh http://localhost:4173/ static --blocked-url-patterns='*decapi.me*'
```

## Código

- `src/content.ts` textos e links · `src/render.ts` HTML gerado no build · `src/main.ts` interatividade
- `src/live.ts` dados ao vivo + polling · `src/terminal.ts` terminal (tecla \`, digitar "sudo", Ctrl+K ou botão no rodapé)
- `src/solar.ts` sistema solar (fallback estático acessível) · `src/solar3d.ts` cena Three.js, carregada só quando aparece na tela
- `server/` servidor + fontes · `shared/` código usado pelo servidor e pelo navegador
