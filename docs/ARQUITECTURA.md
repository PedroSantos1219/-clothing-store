# Arquitectura — Loja de roupa

Desenho da arquitectura pela conversa com Fable 5 em 2026-07-17. Este documento é a fonte de verdade sobre "porquê é assim". Se algo precisa mudar, alterar este documento primeiro e depois o código.

## Stack

```
┌─────────────────────────────────────────────────────────────┐
│  marca.pt  —  Cloudflare Pages                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  apps/loja  (Astro 5 SSR)                             │  │
│  │  ─ Storefront público                                 │  │
│  │  ─ /api/webhooks/stripe                               │  │
│  │  ─ /api/carrinho                                      │  │
│  └────────────────────┬──────────────────────────────────┘  │
└────────────────────────┼─────────────────────────────────────┘
                         │ REST API (Payload)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  admin.marca.pt  —  Railway  (atrás de Cloudflare Access)   │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  apps/backoffice  (Payload CMS 3, Next 15)            │  │
│  │  ─ Colecções: produtos, variantes, encomendas, ...    │  │
│  │  ─ Views custom: Mesa do Dia                          │  │
│  │  ─ Hooks: emitir factura Moloni, notificar Slack      │  │
│  └────────────────────┬──────────────────────────────────┘  │
└────────────────────────┼─────────────────────────────────────┘
                         │ pg pool
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  Supabase  (Postgres 16 + Storage + Auth reservado)         │
│  ─ Todas as tabelas com RLS activo                          │
│  ─ Backups diários incluídos                                │
│  ─ Cópia semanal para R2 noutra conta                       │
└─────────────────────────────────────────────────────────────┘
```

## Decisões chave e porquês

**Storefront não fala com o Postgres directamente.** Só com a API do Payload. RLS Supabase fica activo como rede de segurança — se algo escapa (chave leak, bug de auth), a policy ainda bloqueia. Duas camadas > uma.

**Payload em vez de Medusa.** O pedido era "backoffice 100% personalizado". Payload é editável colecção a colecção em React. Medusa também é possível personalizar mas obriga a lutar contra o admin dele. Payload é mais rápido para chegar a um admin custom.

**Astro em vez de Next para o storefront.** SSR igualmente capaz, mas Astro tem menor bundle no client (produtos, checkout são páginas quase-estáticas), View Transitions nativas (a ideia diferencial da UX), e Cloudflare Pages é natural.

**Cloudflare Pages para storefront, Railway para backoffice.** Pages não corre Postgres nem processo persistente; Railway sim. Cada um faz o que faz melhor.

**Cloudflare Access no admin.** Segundo factor de auth antes até de chegar ao Payload. Bloqueia scans automáticos e força ID corporativo/gmail/etc antes do login normal.

## Ideia diferencial da UX

A loja lê-se como um documento contínuo. A fotografia da peça persiste da grelha → ficha → carrinho via **View Transitions nativas do Astro**. Cada `<img>` de produto recebe `view-transition-name="produto-<id>"`. Não é decorativo — é estrutural: comunica que aquela peça é a mesma peça em cada ecrã.

A ficha de produto é honesta como as da Everlane:
- Medidas reais em cm por tamanho (tiradas da peça física).
- Composição declarada.
- "Modelo veste M, 1,78m".

Ataca directamente a causa nº1 de devoluções em moda.

## Ideia diferencial do backoffice

**Mesa do Dia** — um único ecrã com o que o dono precisa de ver ao chegar de manhã:
- Encomendas a expedir hoje (contagem + link).
- Multibanco pendentes perto de expirar.
- Devoluções à espera.
- Stock baixo.
- Erros de webhook recentes.

Substitui abrir 5 páginas diferentes.

**Margem líquida por SKU** — na lista de produtos, coluna com `preço - custo - portes - embalagem - fee Stripe - taxa de devolução histórica`. O que Shopify Admin não faz.

**Facturação certificada nativa** — hook `afterChange` na colecção Encomendas: quando `estado` muda para `paga`, chama Moloni API, recebe PDF + ATCUD + QR, guarda em `moloni_document_id`, envia email ao cliente. Idem para devoluções → nota de crédito automática.

## Segurança

- Segredos só backend: `STRIPE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `MOLONI_CLIENT_SECRET`, `PAYLOAD_SECRET`.
- Storefront só vê `PUBLIC_*` vars.
- gitleaks no CI.
- CSP restritivo desde o dia 1 (report-only → enforce), sem `unsafe-inline`.
- HSTS com preload.
- Cookies `HttpOnly/Secure/SameSite=Lax`.
- Zod com allow-list em cada endpoint que aceita input.
- MFA obrigatório em admins, Cloudflare Access em `admin.marca.pt`.
- Webhook Stripe: `constructEvent` (HMAC timing-safe), idempotência por `event.id`, anti-replay 5 min, estado nunca muda por redirect.
- Backups Supabase diários + cópia semanal R2 (conta separada) + restore testado.

## O que fica fora do MVP

- Multi-idioma (strings prontas para i18n, mas só PT no MVP).
- Ifthenpay / MB Way / Multibanco (primeira feature pós-lançamento).
- Subscrições, drops com fila, POS, B2B.
- Klarna, "pagar em 3x".
- Recomendador de fitting automático.

## Ordem de construção

Cada linha é um `/ciclo` completo (criativo → executor → cso → qa → devops).

1. **`/ciclo catalogo`** — Payload seed de 5 produtos exemplo + páginas Astro a puxar do Payload + `[slug]` funcional com galeria.
2. **`/ciclo checkout`** — Stripe Payment Element + webhook completo + criar encomenda em BD + Moloni sandbox a emitir factura.
3. **`/ciclo backoffice-operacoes`** — Mesa do Dia com queries reais + pipeline de estados + etiqueta CTT + devoluções com nota de crédito auto.
4. **`/ciclo lancamento`** — legal PT completo (afinado com dados reais), WCAG 2.2 AA, checklist do capítulo 14 do playbook, deploy production.

Depois disto está pronto a abrir.
