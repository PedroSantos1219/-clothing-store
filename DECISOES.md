# DECISOES.md

Registo das decisões arquitecturais deste projecto e placeholders que o Pedro tem de preencher antes de abrir a loja ao público.

## Decisões técnicas (tomadas)

| Decisão | Escolha | Razão |
|---|---|---|
| Arquitectura | Monorepo pnpm com `apps/loja` + `apps/backoffice` | Storefront e admin logicamente separados; deploy independente |
| Storefront | Astro 5 SSR em Cloudflare Pages | Performance no edge, custo baixo, adequado ao SEO de moda |
| Backoffice | Payload CMS 3 (Next 15) em Railway | Admin custom em React sem lutar contra framework |
| Base de dados | Supabase (Postgres + Auth + Storage) | Managed, RLS nativo, backups incluídos |
| Pagamentos | Stripe apenas (por enquanto) | Confirmado por Pedro em 2026-07-17. Ifthenpay adiado |
| Facturação | Moloni via API (activar em `/ciclo checkout`) | Software certificado AT, boa API PT |
| Emails | Resend | API simples, bom para transaccional |
| Auth admin | Payload nativo + MFA + Cloudflare Access | Defesa em profundidade |
| Hosting admin | Railway ou Fly.io | Suporta Payload + Postgres pool |
| DNS | Cloudflare | Já usado para Pages, integração nativa |

## Configuração de marca (`.env` + `brand.ts`)

O storefront lê **toda** a informação de marca de uma fonte única:
`apps/loja/src/config/brand.ts`. Esse ficheiro devolve valores das variáveis
de ambiente `PUBLIC_*` com fallback para placeholders visíveis (ex. `<NIF>`).
Assim o site nunca parte por falta de config, mas denuncia quando não está
preenchido.

Componentes, layouts e páginas legais fazem `import { brand } from '.../config/brand'`
em vez de espalhar `import.meta.env.*` pelo código.

Variáveis lidas (todas em `.env.example`):

| Variável | O que preenche |
|---|---|
| `PUBLIC_SITE_NAME` | Nome comercial |
| `PUBLIC_SITE_SLOGAN` | Tagline curta (opcional; se vazio, o site omite) |
| `PUBLIC_SITE_URL` | URL público completo (canonical, sitemap, JSON-LD) |
| `PUBLIC_SITE_DOMAIN` | Domínio nu (cookies, CSP, robots.txt) |
| `PUBLIC_EMAIL_ENCOMENDAS` | Email funcional para encomendas / devoluções |
| `PUBLIC_EMAIL_PRIVACIDADE` | Email para pedidos RGPD |
| `PUBLIC_LEGAL_DENOMINACAO` | Denominação social |
| `PUBLIC_LEGAL_NIF` | NIF da empresa |
| `PUBLIC_LEGAL_MORADA` | Morada fiscal completa |
| `PUBLIC_SOCIAL_INSTAGRAM` | URL Instagram (opcional) |
| `PUBLIC_SOCIAL_TIKTOK` | URL TikTok (opcional) |
| `PUBLIC_SOCIAL_YOUTUBE` | URL YouTube (opcional) |
| `PUBLIC_SOCIAL_FACEBOOK` | URL Facebook (opcional) |

Ficheiros de Cloudflare Pages (`_headers`, `_redirects`, `robots.txt`)
não podem ler `.env` em runtime — são gerados no `prebuild` a partir de
templates em `apps/loja/public-templates/` pelo script
`apps/loja/scripts/generate-public-files.mjs`.

Assets de marca (favicon, apple-touch-icon, OG image) seguem o mesmo padrão:
o script copia de `public/brand/<ficheiro>` se existir (git-ignored, marca
real do cliente) ou cai para `public/brand-defaults/<ficheiro>` (git-tracked,
neutro).

## Como personalizar para um cliente

1. `cp .env.example .env.local` e preencher todos os `PUBLIC_*` acima.
2. Colocar assets reais em `apps/loja/public/brand/` (mesmos nomes que
   `brand-defaults/`).
3. `pnpm --filter loja dev` — o prebuild regenera tudo.

Nada disto entra no repositório: `.env.local`, `public/brand/`, e os
ficheiros finais gerados estão todos em `.gitignore`.

## Placeholders que ainda ficam em texto literal

Estes vivem em copy de páginas legais e são intencionais até haver decisão:

| Placeholder | Onde vive | O que colocar |
|---|---|---|
| `<X>€ de portes` | Página `envios` no admin | Preço real de portes |
| RAL do sector | Página `termos` no admin | Centro de Arbitragem competente (para moda: CNIACC ou equivalente) |
| `<Definir: envio de retorno...>` | Página `devolucoes` no admin | Política de custo de devolução |

## Conteúdo editorial (gerido no admin, não em código)

Estas peças passaram para o backoffice em `/admin`; o owner/marketing edita
sem precisar de deploy. O storefront lê via API Payload (com cache curta).

- **Categorias** (`/admin/collections/categorias`) — substitui o `select`
  antigo em `Produtos`. Nome, slug, ordem, descrição, imagem, publicado,
  pai. Menu do Header lista as top 5 publicadas por ordem crescente.
- **Páginas** (`/admin/collections/paginas`) — `sobre`, `privacidade`,
  `termos`, `cookies`, `devolucoes`, `envios`, `impacto`. Corpo em rich
  text lexical, renderizado pela rota catch-all `/[slug]`. Só o `owner`
  pode editar (legais são sensíveis).
- **Configuração do site** (`/admin/globals/site-config`) — aviso de topo,
  hero da home, banners promocionais, notas de envios. Marketing edita
  livremente.

Sanidade após personalizar:
```powershell
# grep para confirmar que não sobra nenhum placeholder de marca por engano
grep -rnE "<NOME_DA_MARCA>|<NIF>|<morada|marca\.pt" apps/ --include="*.astro" --include="*.ts"
```

Depois de preencheres o `.env.local`:
```powershell
# grep para confirmar que não sobra nenhum placeholder de marca por engano
grep -rnE "<NOME_DA_MARCA>|<NIF>|<morada|marca\.pt" apps/ --include="*.astro" --include="*.ts"
```

## Decisões que ficam para o Pedro

Estas afectam custo e experiência do cliente. Não as tomo por ti.

- **Portes de envio:** grátis acima de X€ ou sempre pagos? Valor?
- **Devoluções:** custo do envio de retorno — grátis (marca absorve) ou cliente paga?
- **NIF na factura:** pedir sempre ou só quando o cliente preencher?
- **Ambiente PT/UE:** só PT ou toda a UE desde o dia 1? Afecta shipping e IOSS.
- **Multi-idioma:** só PT ou também EN? Se sim, quando?
- **Categorias reais de produto:** o seed cria placeholders neutros
  (T-shirts, Camisas, ...). Renomear ou substituir no admin em
  `/admin/collections/categorias` — não requer alteração de código.
- **Paleta de cores:** os `tokens.css` estão em preto/branco/cinza neutro. Marca escolhe.
- **Tipografia:** hoje serif genérica (Georgia). Escolher tipografia de marca e auto-hospedar em `apps/loja/public/fonts/`.

## O que precisa de contas externas antes do primeiro deploy

- Conta Stripe (modo teste primeiro, modo produção depois).
- Conta Supabase (project novo).
- Conta Moloni (para facturação certificada).
- Conta Resend (para email transaccional).
- Conta Cloudflare (Pages + Access).
- Conta Railway ou Fly.io (para Payload).
- Domínio `.pt` registado (PTisp, Amen).
- DNS SPF/DKIM/DMARC configurado no domínio.

## Segurança — o que tenho de garantir

Estas verificações são bloqueantes antes de qualquer deploy production:

- [ ] `.env` fora do repo (verificar `git ls-files | grep .env`).
- [ ] `gitleaks` limpo em CI.
- [ ] `pnpm audit --audit-level high` limpo.
- [ ] RLS activo em todas as tabelas (`002_rls_policies.sql` corrido).
- [ ] MFA activado em todas as contas admin.
- [ ] Cloudflare Access configurado em `admin.marca.pt`.
- [ ] Webhook Stripe com HMAC + idempotência (skeleton em `webhooks/stripe.ts`).
- [ ] CSP a passar em `securityheaders.com` (≥A).
- [ ] Backup Supabase testado (restore feito uma vez).
- [ ] SPF/DKIM/DMARC verdes.

## Histórico de decisões

- **2026-07-17** — Bootstrap. Fable 5 desenhou arquitectura, Opus 4.7 implementou skeleton. Stripe only para MVP, Ifthenpay adiado, Moloni para o primeiro `/ciclo checkout`.

- **2026-07-27** — Rebrand: marca passa de *Great White* para *White Point*.
  Motivo: nome anterior carregava conotação de predador (tubarão-branco /
  Jaws) que colidia com a missão de conservação marinha. Impacto no código:
  zero — o nome real vive só em `.env.local` via `PUBLIC_SITE_NAME` /
  `PUBLIC_SITE_DOMAIN`, o repo tracked só tem fallbacks `<NOME_DA_MARCA>` /
  `marca.pt` em `apps/loja/src/config/brand.ts`. Sweep aplicado a
  `TODOS.md` + este ficheiro; `docs/AUDITORIA-2026-07-21.md` mantido
  intacto por ser documento histórico.

- **2026-07-24** — `/autoplan` sobre o plano *Redesign Great White* (a marca
  foi rebatizada para *White Point* a 2026-07-27; o plano continua na alçada
  do arquitecto, só o naming muda). CEO e Eng
  concordaram em cortar a Fase D (stock reservations com movimentos
  auditáveis, cron 30 min, endpoint disponibilidade com números). Razões:
  (1) probabilidade real de concorrência com zero encomendas por dia é ~0;
  (2) `afterChange` do Payload não é transaccional entre requests
  concorrentes — modelo exige mutex ao nível de aplicação e SQLite dev não
  reproduz o comportamento Postgres; (3) 5+ blockers arquitecturais só
  nesta fase (indexing plan, worker 1 MB compressed, cache em Workers,
  audit trail integrity). Substituído por decrement simples no futuro
  `/ciclo checkout` via webhook Stripe. Reintroduzir movimentos auditáveis
  quando houver >5 encomendas/dia.

- **2026-07-24** — Endpoint `/api/disponibilidade` devolve buckets
  (`esgotado`/`baixo`/`ok`), nunca números. Razão: números permitem
  enumeração via scraping para sniping de baixo stock (padrão sneaker-bot).
  Componente `AvisoStock` só dispara após 5 segundos de permanência na
  página e só se o bucket for `baixo` — evita empurrão de escassez em
  utilizadores casuais.

- **2026-07-24** — `EXPERIMENTAL_TableFeature` activado no `lexicalEditor()`
  do backoffice para suportar a tabela CNPD na página `/cookies`. Feature
  é experimental na versão `@payloadcms/richtext-lexical@3.86.0` mas os
  nodes gerados (`table`/`tablerow`/`tablecell`) são estáveis o suficiente
  para o parser em `apps/loja/src/lib/lexical.ts` os processar com
  segurança (`colSpan`/`rowSpan` validados como inteiros ≤ 20).

- **2026-07-24** — `/carrinho` e `/sucesso` deixam de dizer "coming soon".
  `/carrinho` lê o cookie `carrinho-pendente` e redirecciona para email do
  cliente (`brand.emails.encomendas`); `/sucesso` aceita `?encomenda=` da
  URL. Motivo: prometer checkout quando ainda não existe é desonesto
  para quem aterra vindo dum futuro Stripe redirect.

- **2026-07-24** — Cortes de âmbito adicionais deixados no `TODOS.md`:
  refactor completo do design system White Point (fonts, coral CTA
  específico), fotografia real, moat vs Ericeira Surf & Skate / Finisterre,
  data-alvo de deploy, escolha Payload vs Shopify pre-PMF. Todos são
  *User Challenges* que exigem input do dono da marca — arquitecto não
  decide sozinho.
