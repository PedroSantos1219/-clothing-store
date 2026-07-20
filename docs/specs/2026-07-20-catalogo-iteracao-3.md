# Spec — Catálogo, iteração 3 (só bloqueios)

**Data:** 2026-07-20
**Ciclo:** feature/catalogo (iteração 3 sobre `85e26aa`)
**Iteração:** 3 de 3 (limite máximo — se algum bloqueio persistir, escalar imediatamente ao Pedro)
**Base:** `docs/specs/2026-07-18-catalogo-iteracao-2.md`

## Objectivo

Fechar exclusivamente os 2 BLOQUEIAs levantados pelo Crítico e pelo QA sobre a iteração 2. Todos os `CORRIGIR` e `NOTA` dos três revisores ficam registados como techdebt e voltam no `/ciclo devops` / `/ciclo checkout`.

## Contexto e origem dos bloqueios

- **Crítico BLOQUEIA #1:** `Footer.astro:17-18,27` tem 3 links mortos (`/loja?categoria=novidades`, `?categoria=esgotados`, `/contactos`). O bloco L da iteração 2 mandou corrigir exactamente este padrão no `Header.astro`; o executor limpou um ficheiro e deixou o gémeo. `Base.astro` monta o `Footer` em todas as páginas.
- **QA BLOQUEIA #1:** `BarraCompraMobile.astro:65` liga `ligarBarraCompra()` só via `astro:page-load`. `Base.astro` não monta `<ClientRouter />` — as View Transitions são CSS-nativo cross-document (`transitions.css:5` `@view-transition { navigation: auto }`). O evento nunca dispara e a barra fica sempre `aria-disabled="true"` mesmo depois de escolher tamanho.

## Critérios de aceitação (por bloco)

### Bloco A — BarraCompraMobile viva sem ClientRouter

1. `apps/loja/src/components/BarraCompraMobile.astro` — adicionar segundo listener para o load inicial cross-document:
   ```ts
   document.addEventListener('DOMContentLoaded', ligarBarraCompra);
   document.addEventListener('astro:page-load', ligarBarraCompra);
   ```
2. Se o `document.readyState` já for `interactive` ou `complete` quando o `<script>` corre (comum em Astro), chamar `ligarBarraCompra()` directamente para cobrir o caso.
3. Não introduzir `<ClientRouter />` no `Base.astro` (View Transitions cross-document é a decisão da iteração 1 — não muda aqui).
4. Manter o `astro:page-load` como listener defensivo — se algum dia o `ClientRouter` entrar, a barra já está preparada.
5. Teste manual do executor:
   - `pnpm --filter loja dev`
   - Abrir `/produtos/t-shirt-oversized-preta` em viewport 375×812.
   - Antes de escolher tamanho: barra diz "Escolhe um tamanho" e botão tem `aria-disabled="true"` — mesmo comportamento actual.
   - Clicar num radio de tamanho: barra passa a "Tamanho M" (ou o escolhido) e botão fica `aria-disabled="false"`.
   - Voltar atrás no browser e clicar noutro produto: mesmo comportamento na nova ficha.

### Bloco B — Footer sem links mortos

6. `apps/loja/src/components/Footer.astro` — remover as 3 entradas:
   - `<li><a href="/loja?categoria=novidades">Novidades</a></li>` (linha 17)
   - `<li><a href="/loja?categoria=esgotados">Últimas unidades</a></li>` (linha 18)
   - `<li><a href="/contactos">Contactos</a></li>` (linha 27)
7. A coluna "Loja" fica com um único link ("Todas as peças") que já existe no Header. **Colapsar a coluna inteira** — remover o `<div class="rodape__coluna">` completo dos títulos "Loja" (linhas 13-20). A coluna "Ajuda" mantém-se com Envios + Devoluções.
8. Ajustar a media query `min-width: 900px` de `2fr 1fr 1fr 1fr` para `2fr 1fr 1fr` (3 colunas em vez de 4).
9. Não criar página `/contactos` neste ciclo — se surgir necessidade legal antes do lançamento, entra no `/ciclo lancamento`. Por agora `/legal/privacidade` cobre a identificação legal (DL 7/2004 art. 10).
10. Teste manual do executor:
    - `curl -s http://localhost:4321/ | grep -Eo 'href="[^"]+"'` — nenhuma ocorrência de `/loja?categoria=novidades`, `/loja?categoria=esgotados`, `/contactos`.
    - Screenshot 1280×800 e 375×812 — Footer visualmente coerente com 3 colunas em desktop, empilhado em mobile.

### Bloco C — Registo

11. `docs/CICLOS.md` — acrescentar entrada `## 2026-07-20 — /ciclo catalogo (iteração 3, cirúrgica)` com os 2 blocos, hash inicial e final, e nota de que os `CORRIGIR/NOTA` dos revisores da iteração 2 ficam registados abaixo como techdebt para `/ciclo devops` e `/ciclo checkout`.
12. Anexar ao final da entrada da iteração 2 a linha `- Iteração 3 (cirúrgica): ver abaixo` para navegação.

## Ordem de commits (2 + 1)

Um commit por bloco, infinitivo PT-PT:
1. `Ligar BarraCompraMobile no DOMContentLoaded para navegacao cross-document`
2. `Remover links mortos do Footer (Novidades, Ultimas unidades, Contactos)`
3. `Actualizar CICLOS.md com iteracao 3 e techdebt registado`

## Não faz parte desta iteração (defer explícito)

Techdebt registado, para ser retomado em `/ciclo devops` (headers, CSP) ou `/ciclo checkout` (UX carrinho):

- **CSO CORRIGIR #1** — headers de segurança + `poweredByHeader: false` no `apps/backoffice/next.config.mjs`. Prazo: antes do primeiro deploy do backoffice.
- **CSO CORRIGIR #2** — CSP `img-src` da loja não cobre o host do backoffice. Prazo: antes do primeiro deploy da loja.
- **CSO CORRIGIR #3** — cookie `carrinho-pendente` sem `Secure`. Curar quando substituir o stub pelo carrinho real.
- **CSO NOTA #1** — `style-src 'unsafe-hashes'` sem hashes. Mover `view-transition-name` inline para classe + regra CSS em `styles/ficha.css`.
- **Crítico CORRIGIR #1** — `/carrinho` não confirma o que foi adicionado. Ler `variante_id` (querystring ou cookie) e mostrar "Adicionámos [produto], tamanho [X]".
- **Crítico CORRIGIR #2** — contador do carrinho no `Header.astro:21` hardcoded a "0". Remover ou ler cookie `carrinho-pendente` no SSR.
- **Crítico CORRIGIR #3** — guia de tamanhos: `medidas_cm` estruturado existe na BD (`Variantes.ts:32-42`) mas nunca chega ao `VarianteSchema` do storefront. Ou expõe medidas por tamanho na ficha, ou remove do backoffice.
- **Crítico CORRIGIR #4** — promessa "Modelo veste M, 1,78m" em `ARQUITECTURA.md:57` não implementada. Adicionar campo `modelo_veste` ao Produtos, ou remover a promessa do doc.
- **QA CORRIGIR #2** — hero da ficha serve original em vez de `sizes.ficha` (Sharp não faz upscale de 1200×1600 para 1600×2133). Ou aumenta o SVG do seed para ≥1700×2266, ou baixar o size `ficha` em `Imagens.ts:12` para 1200×1600.
- **QA CORRIGIR #3** — `sharp` continua em `dependencies` do backoffice (critério 42 da iteração 2 não cumprido). Mover para `devDependencies`.
- **QA CORRIGIR #4** — `/favicon.svg`, `/apple-touch-icon.png`, `/og/default.png` devolvem 404. Criar assets em `apps/loja/public/`.
- **QA NOTA #5** — cookie banner tapa a barra sticky. Ou subir a barra quando banner visível, ou mostrar barra só depois do consentimento.
- **QA NOTA #7** — WCAG 2.5.3 label-content-name-mismatch no link do carrinho (`Header.astro:19-22`).
- **QA NOTA #8** — re-medir Lighthouse mobile contra `astro build && preview` antes de qualquer decisão de performance.

## Regras específicas para o executor

- **Só** os 3 commits acima. Zero refactor lateral, zero "aproveitar para arrumar", zero fixes de `CORRIGIR/NOTA` — mesmo que sejam tentadores. A disciplina de scope é o teste desta iteração.
- Antes de entregar, correr localmente:
  - `pnpm --filter loja dev` — abrir `/produtos/t-shirt-oversized-preta` em 375×812 e confirmar critérios do bloco A (2 estados da barra).
  - `pnpm --filter loja build` — sem erros de TS/Astro.
  - `curl -s http://localhost:4321/ | grep -Eo 'href="[^"]+"'` — confirmar critério 10.
- Commits granulares, infinitivo PT-PT, sem emojis, sem `Co-Authored-By`, sem marcas de IA.
- Nunca `git add -A`. Nunca `push`. Nunca `--no-verify`.
- Se qualquer teste falhar ou algo obrigar a fixes fora dos 2 blocos, **parar e escalar** — a spec diz iteração 3 é a última, e a regra de escalonamento aplica-se.
