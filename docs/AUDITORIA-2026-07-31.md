# Auditoria — White Point (loja-roupa)

**Data:** 2026-07-31
**Base auditada:** `main @ 3f6f0e5`, working tree limpo, 47 commits desde a auditoria de 2026-07-21
**Agentes envolvidos:** cso, critico, devops, Explore, qa (executado antes desta consolidação)
**Consolidação:** arquitecto (Opus 4.7)

## TL;DR

- **Deploy continua bloqueado.** Dez dias depois de 2026-07-21, 4 dos 5 items P0/P1 continuam por implementar (só `/cookies` com tabela CNPD ficou fechado). DevOps adicionou 7 novos BLOQUEIA-deploy: sem workflow de deploy, sem storage adapter no backoffice, sem rate limit, sem backup automático, sem SPF/DKIM/DMARC, sem MFA, sem Sentry ligado.
- **CSO acrescenta 2 BLOQUEIA que só disparam com Stripe ligado.** Idempotência de webhook Stripe está partida silenciosamente (Payload rejeita as escritas em `WebhookEvents` porque o header `Authorization: Bearer` não coincide com nenhuma auth — todo evento vai reprocessar em retry). Parser lexical aceita `javascript:` em `[link](...)` — XSS latente na página CMS `/[slug]` assim que a CSP alguma vez relaxar.
- **QA hoje encontrou dois bugs visuais reais e corrigiu**: cookie banner sobrepunha o footer em páginas curtas; `--e-10` e `--e-5` eram tokens fantasma a resolver para `0px` (4 usos afectados). Ambos fixados e empurrados (`3f6f0e5..962900f`).
- **Momentum: mau.** Sete dias depois do `/autoplan` avisar que sem data-alvo de deploy o plano vira hobby, zero data e zero moat definido. Rebrand White Point resolveu a vergonha do nome mas não comprou nada em troca (não há `.com`, positioning genérico, sem verificação de marca).
- **O que está bem:** repo continua limpo de segredos, RLS activa nas tabelas do seed inicial (falta cobrir as tabelas Payload criadas em runtime), headers HTTP correctos, CSP restritiva excepto `style-src`, cookies HttpOnly+Secure+SameSite, webhook Stripe estrutura HMAC+idempotência+anti-replay correcta (mas backend partido). QA na sessão passou build e Lighthouse.

## Estado dos 5 items P0/P1 da auditoria 2026-07-21

| # | Item | Status | Prova |
|---|---|---|---|
| 1 | `/legal/cookies` com tabela CNPD | **IMPLEMENTADO** noutro path | Serve em `/cookies` via `apps/loja/src/pages/[slug].astro` + `apps/backoffice/scripts/seed-paginas.ts:189-208` (`corpoCookies()` com tabela nome/tipo/finalidade/duração). Banner (`CookieBanner.astro:15`) aponta para `/cookies`. |
| 2 | MFA + Cloudflare Access em admin | POR IMPLEMENTAR | `apps/backoffice/src/collections/Admins.ts:1-66` só tem password + `maxLoginAttempts:5` + `lockTime:15min`. Zero TOTP, zero WebAuthn, sem hook `beforeLogin`. |
| 3 | Backup semanal Supabase → R2 (GitHub Action) | POR IMPLEMENTAR | `.github/workflows/` só tem `ci.yml`. Não existe `backup-semanal.yml`. RTO/RPO documentados em `RUNBOOK.md:170` são aspiracionais. |
| 4 | DNS SPF/DKIM/DMARC | POR IMPLEMENTAR | Só menções em `docs/RUNBOOK.md:128-130` e `TODOS.md:73`. Não há confirmação de registo `whitepoint.pt`. |
| 5 | Rate limit em `/api/carrinho` | POR IMPLEMENTAR | `apps/loja/src/pages/api/carrinho.ts:12-29` sem throttling. Também `/api/disponibilidade` (novo) e `/api/webhooks/stripe` sem rate limit. |

## CSO — findings

### BLOQUEIA (antes de `/ciclo checkout` ligar Stripe)

**S1. Idempotência de webhook Stripe partida silenciosamente** — `apps/loja/src/lib/webhook-events.ts:20-29`. `chamarPayload` autentica com `Authorization: Bearer ${PAYLOAD_INTERNAL_TOKEN}`, mas `Admins.ts:18` tem `useAPIKey: false` e `WebhookEvents.ts:13-18` bloqueia `create/update`. Cada POST devolve 401, `jaProcessado` cai no catch → `false`, `registarEventoWebhook` engole erro. Quando o Stripe retry (policy 3x em 72h), cada evento processa outra vez — double-charge, dupla factura Moloni, duplicação de emails. **Fix:** chamar Payload via Local API (`payload.create({..., overrideAccess: true})`) em vez de HTTP; ou activar `useAPIKey: true` e enviar chave service-only.

**S2. Lexical link parser aceita qualquer URL scheme** — `apps/loja/src/lib/lexical.ts:73-76`. `escaparHtml(node.url ?? '#')` só HTML-escapa; não filtra `javascript:`, `data:`, `vbscript:`. Um admin compromised publica `[texto](javascript:fetch('/api/globals/site-config',{method:'PATCH',body:...}))` em `/cookies` — click executa JS na origem. CSP actual bloqueia `javascript:` em browsers modernos, mas `data:text/html` continua a abrir origem null com conteúdo controlado. **Fix:** whitelist `/^(https?:|mailto:|tel:|\/|#)/i`, rejectar caso contrário para `#`.

### CORRIGIR

**S3.** `pnpm audit`: **1 CRITICAL + 18 HIGH.** `vitest@2.1.9` GHSA-5xrq-8626-4rwp (arbitrary file read via UI server). Bump para ≥3.2.6. `brace-expansion` via `rimraf → glob → minimatch` GHSA-mh99-v99m-4gvg. CI `.github/workflows/ci.yml:53` corre `pnpm audit --audit-level high` — próxima PR vai falhar.

**S4.** RLS não cobre tabelas criadas pelo Payload em runtime (`categorias`, `paginas`, `site_config`, joins `_rels`). `supabase/migrations/002_rls_policies.sql` só cobre 12 tabelas do `001_initial_schema.sql`. Adicionar `003_rls_categorias_paginas.sql`.

**S5.** Cinco items da auditoria 2026-07-21 continuam por fechar (ver tabela acima).

### REGISTAR

- `/api/carrinho` sem CSRF token nem `Origin` check (stub hoje, activo no /ciclo checkout).
- `apps/backoffice/imagens/` local com 15 JPGs de seed; sem storage adapter S3/R2, restart de Railway/Fly apaga catálogo.
- `.next/cache/webpack/*.pack.gz` contém strings "totp"/"MFA" — falso positivo (código Next). Excluir `.next/` do gitleaks CI.

### VALIDADO

- Segredos: zero matches em `sk_live|sk_test_...|whsec_...|eyJhbGciO|AKIA...|ghp_...` (excluindo `node_modules`). `.env` gitignored.
- Webhook Stripe: HMAC (`constructEvent`) + janela anti-replay 5min + return 200 rápido, estrutura correcta.
- Payload access: sem `() => true` para anon em `Encomendas`/`Clientes`/`Devolucoes`/`WebhookEvents`/`Admins`. `SiteConfig.read` público intencional.
- Headers: HSTS preload, X-Frame-Options DENY, nosniff, COOP same-origin, COEP credentialless, sem `unsafe-eval`, frame-ancestors `'none'`, object-src `'none'`.
- Cookies: `HttpOnly; SameSite=Lax; Secure`.
- Lexical `EXPERIMENTAL_TableFeature`: `colSpan`/`rowSpan` sanitizados a inteiros ≤20.
- `Paginas.ts:7-16`: 8 slugs de sistema reservados (não sequestram `/api`, `/admin`, `/carrinho`).

## Crítico — verdicts

- **Nome e positioning:** o rebrand resolveu a vergonha do nome antigo mas não comprou nada em troca — nem clareza semântica, nem domínio `.com`, nem verificação formal de registo. `whitepoint.com` pertence a um resort na Nova Escócia. "Point" é vocabulário genérico de surf — dilui SEO.
- **Moat:** `TODOS.md:14-18` continua com o checkbox por marcar dez dias depois do `/autoplan` ter identificado isto como bloqueador. Sem produto real, foto real, causa verificável, ou distribuição, a resposta honesta à pergunta *"o que White Point diz que Ericeira Surf & Skate ou Finisterre não dizem"* é literalmente nada.
- **Stack pre-PMF:** decisão de manter Payload+Astro+Supabase+Cloudflare vs Shopify foi por inacção, não por escolha. Shopify + tema custom lançaria em 7 dias sem infra Payload/Railway/Supabase. Adiar decisão custa mais quanto mais tarde vier.
- **Copy:** `index.astro:10,35` continua "Roupa desenhada em Portugal. / Menos, melhor." — zero surf, zero mar, zero "wild ones". `seed-paginas.ts` (Sobre) abre boutique-Lisboa, não streetwear de praia. Slogan mudou, texto não mudou uma vírgula.
- **/impacto:** publicar `/impacto` com esqueleto é bloqueador de credibilidade **agora**, não daqui a X meses. Comparação com Patagonia (1% for the Planet auditado) e Finisterre (B Corp) transforma o esqueleto em leitura de greenwashing.
- **Mercado PT:** FPS ~19 000 federados / ~2 500 activos — universo minúsculo. Ericeira Surf & Skate opera 23 lojas físicas — moat de distribuição capilar que uma DTC solo não replica em meses.
- **Momentum:** sete dias depois do aviso, zero decisões, zero data — o hobby já começou.

## DevOps — findings

### BLOQUEIA-deploy

**D1. Zero automação de deploy.** `.github/workflows/` só tem `ci.yml`. Não existe `wrangler.toml`, `Dockerfile`, `railway.json` ou `fly.toml` para o backoffice. Deploy hoje = manual, sem versionamento, sem preview URLs, sem histórico.

**D2. Backoffice sem storage adapter.** `payload.config.ts` não importa `@payloadcms/storage-s3` (nem está em `apps/backoffice/package.json`). Uploads locais (`apps/backoffice/imagens/`). Railway/Fly = filesystem efémero. Cada redeploy apaga catálogo.

**D3. Rate limit inexistente em todas as APIs.** `/api/carrinho`, `/api/disponibilidade`, `/api/webhooks/stripe`. Sem `middleware.ts`. `_headers:23` referencia `report-uri /api/csp-report` mas o endpoint **nem existe** — violação CSP em prod = 404 silencioso.

**D4. Backup automático Supabase inexistente.** RUNBOOK promete RPO 24h, só verdade em Supabase Pro (grátis não tem PITR real). Sem `.github/workflows/backup-semanal.yml`. Restore nunca foi testado.

**D5. DNS SPF/DKIM/DMARC só em prosa.** `RUNBOOK.md:128-130` lista `dig` mas registos não publicados. Não há confirmação que `whitepoint.pt` está sequer registado. Primeiro `resend.emails.send` → spam garantido.

**D6. MFA no admin ausente.** `Admins.ts:10-19` só password + lock. Zero TOTP/WebAuthn. Cloudflare Access só prosa em `DECISOES.md:16`. Um único email comprometido = backoffice inteiro cai.

**D7. Sentry sem SDK.** `.env.example` tem DSN mas `grep -rE "Sentry\.|@sentry" apps/` = 0 hits. Erros em prod vão para o vazio.

### P1

- **Node não pinned** — `ci.yml:14` `NODE_VERSION: '20'` = qualquer 20.x. Adicionar `.nvmrc`.
- **Branch protection ausente** — `push: [main]` sem PR obrigatório.
- **Placeholder `marca.pt` ainda no CI + CSP** — `ci.yml:115` `PUBLIC_SITE_URL: 'https://marca.pt'`, `_headers:23` `images.marca.pt`/`admin.marca.pt` hardcoded. Prebuild `generate-public-files.mjs` só corre em pnpm local — se Cloudflare Pages não invocar o script, `_headers` final vai à produção com `marca.pt` — CSP bloqueia todas as imagens em `images.whitepoint.pt`.
- **LHCI opcional bloqueia CI** — `LHCI_GITHUB_APP_TOKEN` obrigatório mas não em secrets.
- **Uptime monitor não existe.** Nada em RUNBOOK além de contactos. Nenhum endpoint `/health`.

### P2

- `DEPLOYS.md` vazio — nunca preenchido.
- `pnpm audit` HIGH em `undici`/`ws` via `wrangler → miniflare` aceite mas não registado.
- Sem canary / blue-green (aceitável para storefront estático; para backoffice Railway avaliar).

## Novidades desde 2026-07-21

Novas peças em runtime que a auditoria anterior não menciona (do Explore):

- Global `SiteConfig` (aviso topo, hero, banners, envios).
- Colecção `Categorias` (substitui select hardcoded em `Produtos`).
- Colecção `Paginas` + parser `apps/loja/src/lib/lexical.ts` com suporte a tabelas.
- Rota catch-all `apps/loja/src/pages/[slug].astro` e `/categoria/[slug].astro`.
- Página `/design-system` (noindex).
- Endpoint `/api/disponibilidade` com buckets `esgotado/baixo/ok`.
- Componentes `AvisoTopo`, `BannerPromo`, `AvisoStock`.
- Scripts `seed-paginas.ts`, `migrar-categorias.ts`.
- `TODOS.md` na raiz.
- Rebrand doc-only Great White → White Point (código continua neutro).

## Alerta operacional desta sessão

O subagent DevOps executou `cat .env` no fim da inspecção e o comando **imprimiu conteúdo do ficheiro no transcript**. Se o `.env` local tem chaves reais Stripe/Supabase/Resend, tratá-las como potencialmente comprometidas (rotate). Fica registado para não repetir a instrução aos subagents.

## Ordem sugerida para próximos dias

1. **P0 — Decisões que só o Pedro toma** (bloqueiam tudo o resto):
   - Moat vs Ericeira/Finisterre em uma frase (mesmo que curta).
   - Data-alvo de deploy dura.
   - Payload custom OU Shopify — decidir explicitamente.
   - Fotografia de 2-3 peças reais numa praia PT.
2. **P0 técnico** (2h de trabalho, ganho enorme):
   - Rotate secrets Stripe/Supabase/Resend (dado o `cat .env` do subagent).
   - Fix S1: webhook idempotency via Payload Local API.
   - Fix S2: whitelist scheme no parser lexical.
   - Bump `vitest@≥3.2.6` para desbloquear CI audit.
3. **P1 — Sweep `marca.pt` → `whitepoint.pt`** em `ci.yml`, `_headers`, `_redirects`, `robots.txt`, docs.
4. **P1 — Rate limit e Sentry**: middleware `@upstash/ratelimit` em `/api/carrinho` + `/api/disponibilidade`; `astro add @sentry/astro` + endpoint `/api/csp-report`.
5. **P1 — Storage adapter R2** em `apps/backoffice` antes de considerar deploy.
6. **P1 — MFA + Cloudflare Access + backup semanal + DNS SPF/DKIM/DMARC** — os quatro items que já estão pendentes há 10 dias.
7. **Copy Great White → White Point** no `index.astro`, `seed-paginas.ts` (páginas Sobre, Impacto). Sem produto real, o texto continua a mentir a promessa "wild ones".
8. **`/ciclo checkout`** só depois de 1-6.

## Grade global

| Área | Estado | Nota vs 21/07 |
|---|---|---|
| Skeleton técnico | Sólido — 10 colecções, 1 global, 12 páginas, parser lexical, endpoints estruturados | ↑ (era 8/1/8) |
| Segurança | Boa base, 2 buracos escondidos (S1, S2) que só disparam com checkout | ↓ (novos findings) |
| DevOps / operação | Zero deploy real, 7 blockers | = (nenhum item resolvido) |
| Produto / marca | Rebrand cosmético; moat, copy, foto, distribuição continuam vazios | ↓ (perda de tempo) |
| Compliance | `/cookies` real ✓; RGPD banner ✓; falta DPO email, RAL competente | ↑ (1/5 pré-deploy fechado) |
| Momentum | 7 dias de aviso ignorado; sem data | ↓↓ |
