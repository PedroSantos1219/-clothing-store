# Loja de roupa

Storefront + backoffice personalizado para uma marca de roupa portuguesa. Monorepo pnpm com Astro 5 (storefront) e Payload CMS 3 (backoffice).

## Instalação

Requisitos:
- Node ≥20.11
- pnpm ≥9
- Docker (para Postgres local) ou conta Supabase

```powershell
# Clonar (quando existir remoto)
git clone <repo> loja-roupa
cd loja-roupa

# Instalar
pnpm install

# Copiar variáveis de ambiente
cp .env.example .env
# Editar .env com valores reais
```

## Correr em local

Numa janela:
```powershell
# Postgres local (se não usares Supabase)
docker run -d --name loja-pg -e POSTGRES_PASSWORD=password -e POSTGRES_DB=loja_roupa -p 5432:5432 postgres:16

# Aplicar migrações
pnpm --filter backoffice migrate
```

Noutra janela:
```powershell
# Backoffice em http://localhost:3000
pnpm dev:admin
```

Noutra janela:
```powershell
# Storefront em http://localhost:4321
pnpm dev:loja
```

Ou tudo de uma vez:
```powershell
pnpm dev
```

## Testar

```powershell
# Unitários
pnpm test

# E2E (Playwright)
pnpm test:e2e

# Type-check
pnpm typecheck

# Lint
pnpm lint
```

## Build

```powershell
pnpm build
```

## Deploy

- Storefront: Cloudflare Pages via `git push` a `main`.
- Backoffice: Railway/Fly.io via CI.
- Migrações Supabase: aplicadas manualmente com `pnpm --filter backoffice migrate` contra a instância remota.

Ver `docs/RUNBOOK.md` para procedimentos de operação.

## Arquitectura

Ver `docs/ARQUITECTURA.md` (desenho detalhado do Fable 5).

Resumo:
```
apps/loja (Astro 5 SSR, Cloudflare Pages)
    ↓ Storefront API
apps/backoffice (Payload CMS 3, Railway)
    ↓ Postgres pool
supabase (Postgres + Auth + Storage)
```

## Convenções

Ver `CLAUDE.md` — regras que os agentes seguem (PT-PT, mobile-first, segurança, commits).

## Ciclo de features

Este projecto usa o sistema multi-agente em `~/.claude/agents/`. Features novas:

```
/ciclo <descrição da feature>
```

Ver `docs/CICLOS.md` para histórico.

## Segurança

Baseado no Playbook de Segurança & Auditoria para Vibe Coding (13 fases).

Ver `CLAUDE.md` § "Segurança — regras invioláveis" e `DECISOES.md` § "Segurança".

## Legal PT

- Política de privacidade RGPD: `/legal/privacidade`
- Termos: `/legal/termos`
- Devoluções (RJDC 14 dias): `/legal/devolucoes`
- Envios: `/legal/envios`
- Livro de Reclamações Electrónico: linkado no footer.
- Plataforma ODR: linkada no footer.
- Facturação certificada: via Moloni API.
