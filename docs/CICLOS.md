# CICLOS — registo cronológico

Um registo por `/ciclo` completado. Formato:

```
## AAAA-MM-DD HH:MM — <feature>
- Direcção criativa: <nome>
- Spec: docs/specs/AAAA-MM-DD-<slug>.md
- Executor: <N commits, ficheiros principais>
- CSO: <veredicto, iterações>
- QA: <veredicto, Lighthouse scores>
- DevOps: <veredicto>
- Decisão final: <deploy | merge | pausar | reverter>
```

---

## 2026-07-17 06:15 — Bootstrap (esta ronda)

- Direcção criativa: definida por Fable 5 — monorepo pnpm, Astro+Payload+Supabase, View Transitions para continuidade fotográfica, backoffice com Mesa do Dia
- Spec: n/a (bootstrap manual, não via `/ciclo`)
- Executor: Opus 4.7 — estrutura completa, ~40 ficheiros, ver `git log`
- CSO: n/a (base sem features específicas para auditar; primeira auditoria no `/ciclo catalogo`)
- QA: n/a (skeleton)
- DevOps: CI configurado, secrets ainda por adicionar no GitHub
- Decisão final: base pronta para primeiro ciclo real

## 2026-07-17 07:00 — /ciclo catalogo (iteração 1)

- Direcção criativa: **C — Payload SQLite + storage local + barra sticky mobile**
  - Alternativas: A (content collections Aesop-editorial), B (Docker+Postgres+MinIO)
  - Heurística que decidiu: **#6 (bias para acção — recomendação do criativo) + #3 (pragmatismo — evita fricção Docker no Windows) + #2 (blast radius contido — 5-6h com fidelidade real ao próximo ciclo)**
- Spec: `docs/specs/2026-07-17-catalogo.md`
- Executor: 7 commits (`a63a08e` → `80c06d2`), 10 ficheiros
- CSO: **BLOQUEIA** (1) — `access.read: () => true` em Produtos/Variantes/Imagens expõe drafts + stock + SKUs
- Crítico (Sonnet, Fable sem créditos): **BLOQUEIA** (3) — cor invisível no selector (6 radios de tamanho para 2 cores × 3 tamanhos), `/api/carrinho` 404, script inline da barra sticky bloqueado por CSP
- QA: por lançar após iteração 2 (backoffice não sobe — falta Next 15 skeleton do Payload 3, escapada de scope do bootstrap)
- DevOps: pendente
- Decisão auto do arquitecto p/ finding do crítico ("1 cor por produto vs selector"): **Everlane path** — 1 cor por produto, coerente com spec original ("ficha honesta tipo Everlane") + nomes dos produtos já fixam cor
- Estado: fechada; ver iteração 2 abaixo

## 2026-07-18 — /ciclo catalogo (iteração 2)

- Spec: `docs/specs/2026-07-18-catalogo-iteracao-2.md`
- Objectivo: consolidar findings do CSO + crítico + fechar bloqueio arquitectural do Payload 3 (skeleton Next 15)
- Executor: 15 commits, 14 blocos (A–N) implementados
- Principais alterações:
  - Skeleton Next 15 do Payload 3 (`app/(payload)/*`, `next.config.mjs`, scripts `next dev/build/start`)
  - `access.read` das colecções Produtos/Variantes/Imagens filtra drafts para anon
  - `custo_cent` restrito por field-level access a owner/contabilidade
  - Seed a 1 cor por produto (Everlane path), com limpeza de variantes fora do esquema
  - `POST /api/carrinho` stub com validação Zod e cookie de sinalização
  - Barra sticky mobile refactorizada para script bundled (compatível com CSP sem `unsafe-inline`)
  - CSP com `object-src 'none'` e `worker-src 'self'`
  - `URL` de imagem validado com regex http/relativo em Zod
  - Ordem dos tamanhos por índice canónico (XS, S, M, L…)
  - `imageSizes` servidas na grelha (thumb/card) e ficha (ficha)
  - `.env.example` com `DATABASE_URL` vazio por defeito
  - Seed corre `payload.db.migrate()` antes de inserir
  - Link "Novidades" removido do Header (categoria inexistente)
  - Loja distingue "sem peças" de "falha de serviço"
  - Ficha usa layout Base para 404 (em vez de Response cru)
  - Regra `::view-transition-group(*[...])` inválida removida
  - Linha "Preço com IVA incluído" adicionada à ficha
- CSO (2026-07-19): **APROVADO — 0 críticos** (3 CORRIGIR pré-deploy + 6 NOTA)
  - CORRIGIR: `apps/backoffice/next.config.mjs` sem `poweredByHeader:false` nem headers de segurança; CSP `img-src` da loja não cobre host do backoffice; cookie `carrinho-pendente` sem `Secure`.
  - NOTA relevante: `style-src 'unsafe-hashes'` sem hashes vai matar as View Transitions em produção (inline `style="view-transition-name: produto-${id}"` bloqueado por CSP).
- Crítico (2026-07-19): **BLOQUEIA** (1 crítico + 4 CORRIGIR + 4 NOTA + 9 VALIDADO)
  - BLOQUEIO: `Footer.astro:17-18,27` mantém `/loja?categoria=novidades`, `?categoria=esgotados` e `/contactos` — reincidência exacta do bug do Header, presente em 100% das páginas via `Base.astro`.
  - CORRIGIR: página `/carrinho` não confirma o que foi adicionado (produto/tamanho); contador do Header hardcoded a "0"; guia de tamanhos ausente (`medidas_cm` estruturado existe na BD mas nunca chega ao storefront); promessa "Modelo veste M, 1,78m" em `ARQUITECTURA.md` nunca implementada.
- QA (2026-07-20): **CORRIGIR** (1 BLOQUEIA + 3 CORRIGIR + 4 NOTA + 23 VALIDADO)
  - BLOQUEIO: `BarraCompraMobile.astro:65` liga `ligarBarraCompra()` só via `astro:page-load`, mas `Base.astro` não monta `<ClientRouter/>` (View Transitions são CSS-nativo cross-document) — evento nunca dispara e o botão fica sempre `aria-disabled=true`.
  - CORRIGIR: hero da ficha usa `img.url` original em vez de `sizes.ficha` (Sharp não faz upscale das originais 1200×1600 para o alvo 1600×2133); `sharp` continua em `dependencies` do backoffice (critério 42); `/favicon.svg`, `/apple-touch-icon.png`, `/og/default.png` devolvem 404.
  - NOTA: cookie banner tapa a barra sticky (ambos `position:fixed bottom:0`); Footer categorias mortas (confirma bloqueio do Crítico); Lighthouse mobile 68 em dev — irrepresentativo, re-medir em `astro build && preview`.
- Convergências entre revisores (sinal forte): Footer com links mortos (Crítico BLOQUEIA + QA NOTA); CSP `img-src` sem cobrir backoffice (CSO CORRIGIR + Crítico NOTA).
- Estado: **iteração 3 exige decisão do Pedro** — a spec da iteração 2 limitou explicitamente a 2 iterações máximas; à terceira o ciclo escala.
- Iteração 3 (cirúrgica): ver abaixo

## 2026-07-20 — /ciclo catalogo (iteração 3, cirúrgica)

- Spec: `docs/specs/2026-07-20-catalogo-iteracao-3.md`
- Objectivo: fechar exclusivamente os 2 BLOQUEIAs da iteração 2 (Crítico + QA). Zero refactor lateral.
- Base: `e4c8aff`
- Executor: 3 commits (`4b2f415` Bloco A, `0feb9a6` Bloco B, este commit Bloco C), 3 ficheiros
- Alterações:
  - `apps/loja/src/components/BarraCompraMobile.astro` — adicionar listener `DOMContentLoaded` e execução imediata quando `document.readyState` já é `interactive`/`complete`; `astro:page-load` mantido como defensivo. Fecha QA BLOQUEIA #1.
  - `apps/loja/src/components/Footer.astro` — remover 3 links mortos (`/loja?categoria=novidades`, `/loja?categoria=esgotados`, `/contactos`), colapsar coluna "Loja" inteira (link "Todas as peças" já vive no Header), ajustar `grid-template-columns` para `2fr 1fr 1fr`. Fecha Crítico BLOQUEIA #1.
  - `docs/CICLOS.md` — este registo.
- CSO / Crítico / QA: n/a (iteração cirúrgica, sem revisão nova).
- Estado: pronto para merge após validação humana do Pedro.

### Techdebt registado (defer explícito para próximos ciclos)

Fica para `/ciclo devops` (headers, CSP, favicon/OG assets) ou `/ciclo checkout` (UX carrinho, guia de tamanhos):

- **CSO CORRIGIR #1** — headers de segurança + `poweredByHeader: false` no `apps/backoffice/next.config.mjs`. Antes do primeiro deploy do backoffice.
- **CSO CORRIGIR #2** — CSP `img-src` da loja não cobre host do backoffice. Antes do primeiro deploy da loja.
- **CSO CORRIGIR #3** — cookie `carrinho-pendente` sem `Secure`. Curar quando substituir o stub pelo carrinho real.
- **CSO NOTA #1** — `style-src 'unsafe-hashes'` sem hashes. Mover `view-transition-name` inline para classe + regra CSS em `styles/ficha.css`.
- **Crítico CORRIGIR #1** — `/carrinho` não confirma o que foi adicionado. Ler `variante_id` e mostrar "Adicionámos [produto], tamanho [X]".
- **Crítico CORRIGIR #2** — contador do carrinho no `Header.astro:21` hardcoded a "0". Remover ou ler cookie `carrinho-pendente` no SSR.
- **Crítico CORRIGIR #3** — guia de tamanhos: `medidas_cm` estruturado existe na BD mas nunca chega ao `VarianteSchema`. Expor medidas por tamanho ou remover do backoffice.
- **Crítico CORRIGIR #4** — promessa "Modelo veste M, 1,78m" em `ARQUITECTURA.md:57` não implementada. Adicionar campo `modelo_veste` ao Produtos ou remover a promessa do doc.
- **QA CORRIGIR #2** — hero da ficha serve original em vez de `sizes.ficha`. Aumentar SVG do seed para ≥1700×2266 ou baixar o size `ficha` em `Imagens.ts:12` para 1200×1600.
- **QA CORRIGIR #3** — `sharp` em `dependencies` do backoffice; mover para `devDependencies`.
- **QA CORRIGIR #4** — `/favicon.svg`, `/apple-touch-icon.png`, `/og/default.png` devolvem 404. Criar assets em `apps/loja/public/`.
- **QA NOTA #5** — cookie banner tapa a barra sticky. Subir a barra ou mostrá-la só após consentimento.
- **QA NOTA #7** — WCAG 2.5.3 label-content-name-mismatch no link do carrinho (`Header.astro:19-22`).
- **QA NOTA #8** — re-medir Lighthouse mobile contra `astro build && preview` antes de decidir performance.
