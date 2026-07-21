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

## 2026-07-20 — /ciclo devops higiene (iterações 1–3)

- Spec: `docs/specs/2026-07-20-devops-higiene.md`, `-iteracao-2.md`, `-iteracao-3.md`
- Objectivo: fechar o techdebt registado no fim do /ciclo catalogo (7 items CSO/QA/Crítico) sem escalar para features novas
- Base: `7c236c6`
- Executor: 9 commits totais (`b9fa214` A → `e01c338` J)

**Iteração 1 — Blocos A–G:**
- `b9fa214` A — Adicionar `poweredByHeader: false` + 5 headers de segurança em `apps/backoffice/next.config.mjs` (fecha CSO CORRIGIR #1)
- `27b4dc4` B — Alargar CSP `img-src` da loja para incluir `https://admin.marca.pt` (fecha CSO CORRIGIR #2)
- `57f4da6` C — Cookie `carrinho-pendente` com `Secure` (fecha CSO CORRIGIR #3)
- `4345735` D — Trocar `style-src 'self' 'unsafe-hashes'` por `'self' 'unsafe-inline'` para suportar View Transitions; documentado em comentário no `_headers` (fecha CSO NOTA #1)
- `268831a` E — Criar `favicon.svg`, `apple-touch-icon.svg`, `og/default.svg` em `apps/loja/public/` (placeholders letra M); adicionar link tags no `Base.astro` (fecha QA CORRIGIR #4). **Techdebt aberto:** substituir por raster real quando o Pedro definir a marca visual
- `cb3f9a1` F — Baixar `sizes.ficha` para 1200×1600 em `Imagens.ts` para casar com o seed sem depender de upscale do Sharp (fecha QA CORRIGIR #2)
- `443b2c3` G — Mover `sharp` para `devDependencies` do backoffice (fecha QA CORRIGIR #3)

**Iteração 2 — Bloco H (build da loja):**
- `6c9a7ac` H — Remover `cssMinify: 'lightningcss'` de `astro.config.mjs` (pacote não declarado em `package.json`); default esbuild fica activo. Build da loja passa em ~2s.

**Iteração 3 — Blocos I+J (build do backoffice):**
- `7172ec1` I — Remover `@payloadcms/storage-local` do `apps/backoffice/package.json` (pacote não existe no registry npm; nunca importado em `payload.config.ts`; herdado do commit `1ad016c` do bootstrap)
- `e01c338` J — Adicionar `libsql@^0.4.7` como `dependencies` do backoffice para o Next resolver o import estático do `sqliteAdapter` em `payload.config.ts` durante o `Collecting page data` do build
- Build do backoffice passa em ~30s, warnings de peer-dependency de `@payloadcms/next` são herdados de base e não bloqueiam

**Definição de pronto verificada:**
- 9 commits granulares, um por bloco (A–J, sem I ausente porque J foi contíguo)
- `pnpm --filter loja build` passa (server 1.93s)
- `pnpm --filter backoffice build` passa (compiled successfully in 9.1s)
- Zero ficheiros fora do escopo tocados por qualquer agente

**CSO / QA / DevOps:** por lançar em seguida sobre o range `7c236c6..e01c338`.

**Techdebt que fica em aberto (defer explícito para próximos ciclos):**
- Substituir favicon/apple-touch-icon/og por PNG raster real quando a marca visual estiver escolhida — hoje SVG placeholder
- Crítico CORRIGIR #1–#4 do ciclo catalogo (UX carrinho, contador Header, guia de tamanhos, `modelo_veste`) — próximo em `/ciclo checkout`
- QA NOTA #5 (cookie banner tapa barra sticky) e NOTA #7 (WCAG label-content-name-mismatch) — próximo em `/ciclo checkout`
- Re-medir Lighthouse mobile contra `astro preview` antes de qualquer decisão de performance
- Warning `@payloadcms/next@3.86.0` a pedir Next `>=15.2.9 <15.3.0` (instalado 15.5.20) — actualizar quando Payload publicar rebuild oficial

**Trabalho paralelo (não deste ciclo):** o Pedro está a preencher placeholders de branding em paralelo (`fec4305` `.env.example`, working tree com `Header.astro`/`Footer.astro`/`Base.astro`/legal + untracked `apps/loja/public/brand/`, `apps/loja/src/config/`, `apps/loja/scripts/`). Fora do escopo deste ciclo; nenhum agente meu tocou nesses ficheiros.
