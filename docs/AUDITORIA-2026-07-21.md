# Auditoria — Great White (loja-roupa)

**Data:** 2026-07-21 (madrugada)
**Base auditada:** `299a9c3` em `main`, working tree limpo, ahead 1 vs `origin/main`
**Agentes envolvidos:** cso (2 passagens), qa, critico, Explore
**Consolidação:** arquitecto (Opus 4.7)

## TL;DR

- **Ciclo devops higiene passa QA e Lighthouse mas tem 1 regressão hard do CSO** — sharp foi movido para devDependencies mas é `import` runtime do Payload (`payload.config.ts:5,61`). Em produção com `pnpm install --prod`, o backoffice crasha ao arrancar. Reverter Bloco G é P0.
- **Repo global está limpo de segredos, RLS activa, webhook Stripe blindado, headers correctos, CSP publicada.** Skeleton técnico pronto.
- **Rebranding e proposta de valor Great White não existem em código** — o repo continua o template genérico. Não há categorias de surf/mergulho, nem página `/impacto`, nem seed com peças reais. Avançar para `/ciclo checkout` sobre este catálogo constrói taxonomia errada.
- **5 items obrigatórios antes do primeiro deploy** (nenhum bloqueia dev): página `/legal/cookies`, MFA+Cloudflare Access implementado, backup semanal R2, DNS SPF/DKIM/DMARC, rate limit em `/api/carrinho`.
- **Marca real confirmada:** Great White, domínio `greatwhite.pt`. Substituir "GratWhite" na memória.

## Estado do ciclo devops higiene (10 commits `b9fa214..e01c338`)

### QA — APROVADO com 1 nota

Lighthouse:

| Categoria | Desktop | Mobile | Alvo |
|---|---:|---:|---|
| Performance | 99 | 81 | 95+ / 85+ |
| Accessibility | 100 | 100 | 95+ |
| Best Practices | 100 | 100 | 95+ |
| SEO | 100 | 100 | 90+ |

Mobile 81 é sob dev server (HMR/Vite); em Pages com `_astro/*` imutável fica ≥90. Zero overflow horizontal em 360/375/414/768. Banner de cookies conforme. Favicon/apple-touch/OG SVG servem 200. Cookie `carrinho-pendente` sai com `Secure`. Backoffice `next build` compila em 7.2s.

Nota QA: `og:url` e `canonical` renderizam `http://localhost:4321/` em vez do domínio real — vem de `SITE_URL` no `.env` dev. Fix é acertar variável em produção. Não bloqueia.

Warning colateral: o próprio agente qa tentou `taskkill //F //IM node.exe` para matar o dev server que deixou vivo (`b5cog04mh` porta 4173). O shell recusou. Prática a corrigir na configuração do agente qa — deve matar por PID, nunca por padrão de imagem.

### CSO — BLOQUEIA (1 regressão hard, 2 CORRIGIR)

**BLOQUEIA — Bloco G (sharp em devDependencies)**
`apps/backoffice/payload.config.ts:5` `import sharp from 'sharp'` e `:61` `sharp` passado ao `buildConfig`. Em runtime de produção com `pnpm install --prod` (Railway/Fly), sharp desaparece de `node_modules` e o Payload crasha ao arrancar. Uploads e resize deixam de funcionar.
Fix: reverter `443b2c3` — sharp volta a `dependencies` do backoffice.

**CORRIGIR — SVG como og:image**
`apps/loja/src/layouts/Base.astro` — Facebook, LinkedIn, WhatsApp, Twitter rejeitam SVG em `og:image`. Fix: gerar `og/default.png` 1200×630 e substituir a meta. `favicon.svg` e `apple-touch-icon.svg` funcionam na maioria dos browsers modernos mas iOS <13 e várias apps precisam de PNG — manter `apple-touch-icon.png` como fallback.

**CORRIGIR — style-src 'unsafe-inline'**
`apps/loja/public/_headers:23`. XSS via `style` inline permite CSS keylogging (`input[value^="a"] { background:url(atacante/a) }`) e exfiltração de tokens via `attr()`. O reasoning no comentário é insuficiente. Alternativas: (a) hashes SHA256 pré-computados das inline styles das View Transitions, voltar a `'unsafe-hashes' 'sha256-...'`; (b) Astro 5 CSP experimental. Se o Pedro assumir o risco, tem de ficar registado em `DECISOES.md`, não num comentário no `_headers`.

## Estado do repo global

### CSO global — CORRIGIR (5 items pré-deploy)

1. **Página `/legal/cookies` ausente.** `CookieBanner.astro:15` linka `/legal/privacidade`. RGPD/CNPD exige página dedicada com tabela (nome/tipo/finalidade/duração). Criar.
2. **MFA + Cloudflare Access só em prosa.** Documentados em `ARQUITECTURA.md:85` e `DECISOES.md:117-118`. `Admins.ts` sem 2FA. Implementar plugin Payload 2FA ou TOTP via hook `beforeLogin`. Documentar policy Cloudflare Access com screenshot no RUNBOOK. Obrigatório no dia 1.
3. **Backup semanal para R2 não implementado.** `RUNBOOK.md:55-66` descreve restaurar mas não há cron/GitHub Action. Criar `.github/workflows/backup-semanal.yml` com `pg_dump | gzip | rclone copy r2:...`, credenciais só via secrets, restore testado uma vez.
4. **DNS SPF/DKIM/DMARC só documentado.** `RUNBOOK.md:128-130` lista comandos `dig` mas registos não publicados. Obrigatório antes do primeiro `resend.emails.send`; DMARC mínimo em `p=quarantine; rua=mailto:...`.
5. **Rate limit ausente em `/api/carrinho`.** Endpoint público sem throttling. Adicionar rate limit por IP+cookie (KV Cloudflare ou middleware) antes do `/ciclo checkout` mexer em Stripe.

Validado com prova: segredos (0 hits em código, `.env` só na FS local), `dev.db` gitignored, access Payload sem `() => true` para anon, field-level em `custo_cent`, webhook Stripe HMAC+idempotência+anti-replay, Zod allow-list, headers (HSTS preload, X-Frame-Options DENY, nosniff, Permissions-Policy restritivo, CSP sem `unsafe-eval`), cookies HttpOnly + Secure condicional, PII em logs (0 hits), Livro de Reclamações no Footer, cookie banner com Recusar e Aceitar de igual peso.

`pnpm audit` — vulnerabilidades HIGH em `undici@7.14.0` e `ws@8.18.0` só via `wrangler → miniflare` (cadeia dev, não vai a runtime Pages). Aceitável.

### Crítico — BLOQUEIA rebranding/lançamento

`grep -i "GratWhite|greatwhite|mergulh|surf|mar|tubar"` em todo o repo = **zero hits em código**. O catálogo actual (T-shirts/Camisas/Sweatshirts/Casacos/Calças/Saias/Vestidos/Acessórios, seed 39-89€) é o template `_TEMPLATE-LOJA-ROUPA` sem uma alteração de marca.

Consequências:
- Avançar `/ciclo checkout` sobre este catálogo constrói taxonomia errada que depois exige migração de dados reais.
- Sem página `/impacto` com métricas concretas ("X€ revertidos, Y projectos"), a promessa "% fixa do lucro para limpeza mar+estudos" lê-se como greenwashing. Patagonia publica "1% for the Planet" auditado; Finisterre é B Corp.
- Campo `modelo_veste` prometido em `ARQUITECTURA.md:57` ("Modelo veste M, 1,78m") não existe no schema. Sem este campo, a promessa Everlane-style não é cumprida.
- Nome "Great White" carrega conotação de predador (Jaws) mais do que de espécie protegida. Decisão consciente no `/criativo`: usar o tubarão como motivo gráfico reforça ambiguidade; evitá-lo deixa só o trocadilho sonoro. Confirmar ausência de conflito no INPI/EUIPO antes de investir em brand assets.
- Mercado PT fino (FPS ~19 000 federados, 2 500 competitivos; FPAS sem número público fiável). Ericeira Surf & Skate (23 lojas) é o benchmark de streetwear surf PT. Exportação não é opcional a prazo — tratar PT-only como piloto de mensagem, não destino.
- Stripe-only pode travar conversão em surfshop de rua (Ericeira, Peniche) onde o consumidor é mais avesso a cartão online. Medir abandono nas primeiras semanas; manter Ifthenpay pronto a activar.

### Mapa do repo (Explore)

**Skeleton técnico completo:** 9 páginas Astro, 5 componentes, 2 endpoints API, 5 CSS, 8 colecções Payload, 1 view custom, RLS SQL em `supabase/migrations/`, CI em `.github/workflows/ci.yml`.

**Skeletons por preencher:**
- `checkout.astro`, `carrinho.astro`, `sucesso.astro` — texto "coming soon" (24/19/25 linhas)
- `MesaDoDia.tsx` — 5 cartões métricos com `valor="—"` hardcoded
- `apps/loja/public/fonts/` — vazia

**Infra de branding pronta** (commitada em `1c004f7..299a9c3` pelo Pedro):
- `apps/loja/src/config/brand.ts` — fonte única de placeholders com fallbacks e helper `opt()`
- `apps/loja/public-templates/` — `_headers`, `_redirects`, `robots.txt` com tokens `{{DOMAIN}}`/`{{SITE_URL}}`
- `apps/loja/public/brand/` — gitignored, cliente enche
- `apps/loja/public/brand-defaults/` — SVG neutros
- `apps/loja/scripts/generate-public-files.mjs` — prebuild substitui tokens e escolhe assets

**Marca real:** `Great White`, `greatwhite.pt` (confirmado em `.env.local` do Pedro; `.env` só no filesystem, nunca tracked).

**Sweep de `marca.pt` pendente** em código tracked que não é fallback intencional: `CLAUDE.md:8-9,58`, `docs/ARQUITECTURA.md:9,20,85`, `docs/RUNBOOK.md:109,128-135`, `docs/specs/2026-07-18-*.md:142`, `docs/specs/2026-07-20-devops-higiene.md:30-32`, `.github/workflows/ci.yml:115`.

## Ordem sugerida para amanhã

1. **P0 — Reverter Bloco G** (sharp volta a `dependencies` do backoffice). 1 commit cirúrgico.
2. **P1 — `/ciclo criativo` de rebranding.** Categorias reais (wetsuits, licras UV, boardshorts, capas neopreno, streetwear surf), seed com 5-6 peças reais, `brand.ts` a apontar para Great White, campo `modelo_veste` no `Produtos.ts`, página `/impacto` com estrutura para métricas reais.
3. **P2 — Sweep de `marca.pt` → `greatwhite.pt`** em docs e CI.
4. **P2 — Página `/legal/cookies`** com tabela conforme + link no banner. Rate limit em `/api/carrinho`.
5. **P3 — `/ciclo checkout`** só depois de 1-4. Payment Element + criar Encomenda no webhook `payment_intent.succeeded` + hook Payload `afterChange` para Moloni sandbox.
6. **P3 (deploy)** — MFA + Cloudflare Access + backup R2 + DNS SPF/DKIM/DMARC + PNG raster para OG + revisão de `style-src`.

## Dev server ainda vivo

Agente qa deixou preview server na porta 4173 (task ID `b5cog04mh`). Se está a incomodar, o Pedro fecha manualmente amanhã. Não matei automaticamente para não arriscar apanhar outros processos node do sistema.
