# CLAUDE.md — Loja de roupa

Este ficheiro é lido por todos os agentes que trabalham neste projecto (arquitecto, criativo, executor, cso, qa, devops). Define convenções e contexto que **têm de ser respeitados sem excepção**.

## Sobre o projecto

Monorepo pnpm com duas aplicações:
- `apps/loja` — storefront Astro 5 SSR (Cloudflare Pages) em `marca.pt`.
- `apps/backoffice` — Payload CMS 3 sobre Postgres (Railway) em `admin.marca.pt`.

O storefront **nunca** fala directamente com a base de dados — só com a API do Payload. RLS Supabase activo como rede de segurança.

## Idioma e voz

- **PT-PT em tudo** (código user-facing, comentários, commits, docs).
- Acentos correctos: força, música, ç, à, é, ó.
- "Ficheiro" (não "arquivo"), "ecrã" (não "tela"), "carrinho" (não "carrito").
- Zero clichés de IA: nada de "crucial", "robust", "seamless", "leverage", "delve", "elevate", "unlock", "empower".
- Zero emojis em código, commits, docs, comentários.
- Sem "!" excessivo em textos user-facing. "Adicionar ao carrinho" não "Adiciona já!".

## Convenções de código

**Estrutura:**
- CSS separado em `src/styles/` (`tokens.css`, `reset.css`, `base.css`, `transitions.css`).
- Componentes em `src/components/` (Astro).
- Layouts em `src/layouts/`.
- Bibliotecas puras em `src/lib/` (Stripe, Payload, helpers).
- Nunca CSS ou JS inline, salvo `<style>`/`<script>` dentro do próprio componente Astro.

**Nomes:**
- Componentes e funções públicas em inglês (`ProductCard`, `useCart`).
- Comentários e strings user-facing em PT-PT.
- Variáveis internas podem ser PT-PT se ajudar (`carrinho`, `totalComIva`).

**Comentários:**
- Só quando o *porquê* não é claro pelo código.
- Uma linha, sem cerimónia.
- Zero "// isto incrementa o contador" ou similar.
- Zero TODO/FIXME — se está TODO, cria issue.

**Mobile-first, sempre:**
- Escreve primeiro para 360px e sobe com media queries.
- Testa em 360/375/414/768 antes de dar por feito.
- Botões e alvos táctil ≥44×44px.
- Nunca overflow horizontal na página.

## Segurança — regras invioláveis

Baseado no Playbook de Segurança & Auditoria para Vibe Coding (13 fases).

1. **Segredos:** nunca no repo. `.env` em `.gitignore`. Chaves só backend (`STRIPE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `MOLONI_CLIENT_SECRET`).
2. **Webhooks:** HMAC validado com `constructEvent` (Stripe), idempotência por `event.id` em `webhook_events`, anti-replay 5 min.
3. **RLS:** activo em TODAS as tabelas com dados de cliente ou negócio. Nenhuma policy `USING (true)` para `anon`.
4. **Validação:** todo input do cliente passa por Zod com allow-list explícito. Nunca `Object.assign(entity, req.body)`.
5. **Estado da encomenda:** muda pelo webhook confirmado do gateway, nunca por redirect no browser.
6. **Headers:** HSTS, CSP restritivo (sem `unsafe-inline` em produção), X-Frame-Options DENY, X-Content-Type-Options nosniff.
7. **Auth admin:** MFA obrigatório, Cloudflare Access no `admin.marca.pt`.
8. **Passwords:** Argon2id via Payload (nunca MD5/SHA1/plaintext).
9. **Backups:** Supabase diário + cópia semanal para R2 noutra conta. Restore testado.
10. **Logs:** sem PII (emails, moradas, NIFs, cartões). Data masking na origem.

## Commits

- Mensagens em **PT-PT no infinitivo**, sem emojis.
- Uma unidade lógica por commit.
- Nunca `git add -A`; adicionar ficheiros específicos.
- Nunca `--no-verify`.
- Nunca `push` sem passar por CI verde e aprovação humana.

Exemplos:
- Bom: `Adicionar validação Zod ao endpoint POST /api/carrinho`
- Bom: `Corrigir cálculo de IVA em pedidos com desconto`
- Mau: `feat: added zod` (inglês, prefixo)
- Mau: `fix stuff` (vago)

## Fluxo de trabalho

Este projecto usa o sistema multi-agente em `~/.claude/agents/`. Features novas via:

```
/ciclo <descrição da feature>
```

Ordem sugerida das próximas fases (via `/ciclo`):
1. `catalogo` — schema Payload + seed produtos + páginas Astro.
2. `checkout` — Stripe Payment Element + webhook completo + Moloni sandbox.
3. `backoffice-operacoes` — Mesa do Dia + pipeline pedidos + devoluções.
4. `lancamento` — legal PT completo, WCAG AA, checklist do capítulo 14 do playbook.

## O que fica FORA do MVP

- Multi-idioma (strings já centralizadas para adicionar depois).
- Ifthenpay / MB Way / Multibanco (primeira feature pós-lançamento).
- Subscrições e drops com fila.
- POS e B2B.
- Klarna e "pagar em 3x".
- Recomendador de fitting automático.

## Documentos importantes neste projecto

- `DECISOES.md` — decisões arquitecturais e placeholders a preencher pelo Pedro.
- `docs/ARQUITECTURA.md` — arquitectura desenhada pelo Fable 5.
- `docs/RUNBOOK.md` — o que fazer quando algo parte.
- `docs/specs/` — uma spec por ciclo.
- `docs/CICLOS.md` — registo cronológico dos ciclos.
- `docs/DEPLOYS.md` — registo de deploys em produção.
