# Spec — Catálogo, iteração 2 (consolidação de findings)

**Data:** 2026-07-18
**Ciclo:** feature/catalogo (iteração 2 sobre 80c06d2)
**Iteração:** 2 de máximo 2 (à terceira, ciclo pára e escala ao Pedro)
**Base:** `docs/specs/2026-07-17-catalogo.md` (iteração 1)

## Objectivo

Fechar todos os bloqueios e correcções levantados pelo CSO e pelo Crítico após a iteração 1, mais o bloqueio arquitectural do Payload 3 (falta Next 15 skeleton). Deixar o ciclo catalogo pronto para o QA correr ponta-a-ponta.

## Contexto e origem dos findings

- **CSO** (auditoria de segurança, 13 fases): veredicto **BLOQUEIA** — 1 crítico + 2 correcções + 4 notas.
- **Crítico** (senso comum + pesquisa web Everlane/Baymard/ASAE): veredicto **BLOQUEIA** — 3 críticos + 7 correcções + 7 notas + 8 validados.
- **Bloqueio arquitectural:** o `dev` script do backoffice usa `payload dev` que não existe em Payload 3; falta todo o skeleton Next 15 (`app/(payload)/*`, `next.config.mjs`, `next-env.d.ts`).
- **Decisão de auto** do arquitecto para o único ponto ambíguo do crítico: **Everlane path** — 1 cor por produto, variantes só de tamanho. Coerente com spec original ("ficha honesta tipo Everlane") + nomes actuais fixam cor.

## Critérios de aceitação (por bloco)

### Bloco A — Skeleton Next 15 do Payload 3 (bloqueio arquitectural)

1. `apps/backoffice/next.config.mjs` existe, aplica `withPayload` de `@payloadcms/next/withPayload`.
2. `apps/backoffice/next-env.d.ts` com referências oficiais Next.
3. `apps/backoffice/app/(payload)/layout.tsx` com `RootLayout` do `@payloadcms/next/layouts`, importa `@payloadcms/next/css`, expõe `serverFunction` via `handleServerFunctions`, importa `@payload-config`.
4. `apps/backoffice/app/(payload)/admin/[[...segments]]/page.tsx` com `RootPage` + `generatePageMetadata` do `@payloadcms/next/views`.
5. `apps/backoffice/app/(payload)/admin/[[...segments]]/not-found.tsx` com `NotFoundPage`.
6. `apps/backoffice/app/(payload)/admin/importMap.js` (placeholder inicial `export const importMap = {}`).
7. `apps/backoffice/app/(payload)/api/[...slug]/route.ts` com `REST_GET/POST/DELETE/PATCH/PUT/OPTIONS` de `@payloadcms/next/routes`.
8. `apps/backoffice/app/(payload)/api/graphql/route.ts` com `GRAPHQL_POST` e `OPTIONS`.
9. `apps/backoffice/app/(payload)/api/graphql-playground/route.ts` com `GRAPHQL_PLAYGROUND_GET`.
10. `apps/backoffice/tsconfig.json` inclui path `"@payload-config": ["./payload.config.ts"]` e `include` cobre `"app"` + `".next/types/**/*.ts"`.
11. `apps/backoffice/package.json` scripts:
    - `dev`: `next dev -p 3000`
    - `devsafe`: `rm -rf .next && next dev -p 3000`
    - `build`: `next build`
    - `start`: `next start -p 3000`
12. `pnpm --filter backoffice dev` arranca sem erros; `curl http://localhost:3000/admin` devolve HTML do admin (200) e `curl http://localhost:3000/api/produtos?limit=1` devolve JSON válido.

### Bloco B — Segurança do REST público (CSO BLOQUEIA #1)

13. `Produtos.ts`: `access.read` devolve `true` para admin autenticado, e `{ publicado: { equals: true } }` para anon.
14. `Variantes.ts`: `access.read` devolve `true` para admin, e `{ 'produto.publicado': { equals: true } }` para anon.
15. `Imagens.ts`: `access.read` como em Variantes.
16. `custo_cent` do produto: field-level `access.read` restrito a `owner` e `contabilidade`. Testar via `curl -s http://localhost:3000/api/produtos?limit=1` — o campo NÃO aparece na resposta anónima.
17. Teste manual documentado no relatório do executor: `curl -s "http://localhost:3000/api/produtos?where[publicado][equals]=false"` devolve `{ "docs": [], "totalDocs": 0, ... }` — draft não escapa.

### Bloco C — Cor invisível (Crítico BLOQUEIA #1) — Everlane path

18. Alterar o seed para gerar **1 cor por produto** (5 produtos = 5 cores implícitas nos nomes; 3 variantes de tamanho cada = 15 variantes totais em vez de 30).
19. As `imagens_exemplo` continuam 3 por produto (sem variantes por cor).
20. Ficha do produto: remover selector de cor (não é necessário); `[slug].astro` continua com `radiogroup` só de tamanho, mas ordem por índice canónico (ver bloco D).
21. Documentar no seed com comentário PT-PT: "1 cor por produto — coerente com abordagem Everlane; multi-cor viria com selector explícito no futuro."

### Bloco D — Fluxo carrinho não parte (Crítico BLOQUEIA #2)

22. Criar stub `apps/loja/src/pages/api/carrinho.ts` que aceita POST, valida `variante_id` com Zod, responde 303 para `/carrinho` com header `Set-Cookie` `carrinho-pendente=1; Path=/; HttpOnly; SameSite=Lax`.
23. A página `/carrinho` (já skeleton) mostra mensagem honesta em PT-PT: "Checkout ainda em preparação — o carrinho funcional chega no próximo ciclo." Zero placeholders vazios.

### Bloco E — Barra sticky compatível com CSP (Crítico BLOQUEIA #3 + CSO NOTA #2)

24. Refactorizar `BarraCompraMobile.astro`: remover `is:inline define:vars`, usar `<script>` normal (bundled pelo Astro) que lê o id do formulário de um `data-form-id` atribuído no HTML.
25. O script deve ligar-se via `document.addEventListener('astro:page-load', ...)` para re-executar após View Transitions.
26. O botão da barra **não** começa `disabled` (o `required` dos radios já trava submits sem selecção); passa a `aria-disabled="true"` visualmente até tamanho estar seleccionado (não bloqueia funcionalmente).
27. Confirmar em local com CSP simulado (curl -H "Content-Security-Policy: ...") ou pelo menos com o `_headers` alinhado.

### Bloco F — CSP mais restrito (CSO NOTA #1)

28. Adicionar `object-src 'none'` e `worker-src 'self'` à CSP em `apps/loja/public/_headers`.

### Bloco G — Validação de URL de imagem (CSO NOTA #3)

29. `apps/loja/src/lib/payload.ts` — `ImagemSchema.url` valida com `z.string().regex(/^(https?:\/\/|\/)/, 'URL de imagem inválida')` — rejeita `javascript:`, `data:` e outros schemes.

### Bloco H — Ordem dos tamanhos (Crítico CORRIGIR #1)

30. `payload.ts` — em vez de `sort: 'tamanho'` na API do Payload, ordenar em memória pelo array canónico `['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Único']`.

### Bloco I — Grelha serve `imageSizes` (Crítico CORRIGIR #2)

31. `ImagemSchema` no `payload.ts` ganha campo `sizes: z.object({ thumb: z.object({ url: z.string() }).optional(), card: z.object({ url: z.string() }).optional(), ficha: z.object({ url: z.string() }).optional() }).optional()`.
32. `loja/index.astro` — usa `sizes.card.url` para src principal e `srcset` com `sizes.thumb.url 400w, sizes.card.url 800w`.
33. `produtos/[slug].astro` — usa `sizes.ficha.url` para a hero.

### Bloco J — `.env.example` coerente (Crítico CORRIGIR #3)

34. `DATABASE_URL=` (vazio por defeito) + comentário `# Descomentar para Postgres em produção:` seguido de exemplo comentado.

### Bloco K — Seed corre migrate (Crítico CORRIGIR #4)

35. `apps/backoffice/scripts/seed.ts` — chamar `await payload.db.migrate()` (ou equivalente Payload 3) no início do script, antes de qualquer `payload.create`.
36. Alternativa (documentada e escolhida): forçar `push: true` no adapter dev — mas isso não é para produção, portanto migrate é o caminho certo.

### Bloco L — Link "Novidades" (Crítico CORRIGIR #5)

37. `Header.astro` — remover link "Novidades" (categoria não existe). Ou substituir por `/loja` (todos), ou por categoria real quando existir. Escolha do executor: **remover** por agora, para não introduzir link morto.

### Bloco M — Distinguir erro de vazio (Crítico CORRIGIR #6)

38. `listarProdutos` devolve `{ ok: true, produtos: [] }` em sucesso vazio, e `{ ok: false, produtos: [] }` em falha de fetch.
39. `loja/index.astro` mostra mensagens diferentes: "Sem peças nesta categoria" vs "Não conseguimos carregar a loja neste momento. Tenta refrescar."
40. `[slug].astro` — 404 devolve página com layout Base.astro em vez de `Response('Peça não encontrada', 404)` cru.

### Bloco N — Qualidade (várias notas)

41. Corrigir `::view-transition-group(*[name^='produto-'])` para sintaxe válida ou remover (View Transitions funcionam pelos nomes de qualquer forma).
42. `sharp` movido de `dependencies` para `devDependencies` do backoffice.
43. Casts `as never` no `seed.ts`: correr `payload generate:types` e remover casts. Se generate:types requer BD, aceitar generate após primeiro seed.
44. Ficha de produto ganha uma linha: "Preço com IVA incluído" (DL 138/90 PT).
45. Actualizar `docs/CICLOS.md` no fim: nº de commits real da iteração 1 (7) + registo da iteração 2.

## Ordem sugerida de commits (indicativa)

Um commit por bloco (14 commits totais é aceitável), infinitivo PT-PT:
1. `Adicionar skeleton Next 15 do Payload 3 (app router + config)`
2. `Corrigir scripts dev/build/start do backoffice para Next`
3. `Actualizar tsconfig do backoffice com paths Next e @payload-config`
4. `Blindar access.read das colecções Produtos/Variantes/Imagens contra anon`
5. `Restringir custo_cent do produto a papéis owner/contabilidade`
6. `Simplificar seed para uma cor por produto (Everlane path)`
7. `Adicionar stub POST /api/carrinho e mensagem honesta em /carrinho`
8. `Refactorizar barra sticky mobile para script bundled sem CSP inline`
9. `Restringir CSP com object-src none e worker-src self`
10. `Validar url de imagem com regex http/relativo em Zod`
11. `Ordenar tamanhos por índice canónico em vez de alfabético`
12. `Servir imageSizes na grelha e na ficha com srcset`
13. `Corrigir .env.example para DATABASE_URL vazio por defeito`
14. `Correr migrate no seed antes de inserir produtos`
15. `Remover link Novidades do Header (categoria inexistente)`
16. `Distinguir loja vazia de falha de serviço nas mensagens`
17. `Actualizar 404 da ficha para usar layout Base`
18. `Corrigir sintaxe da regra de View Transitions inválida`
19. `Mover sharp para devDependencies do backoffice`
20. `Adicionar linha IVA incluído na ficha de produto`
21. `Actualizar CICLOS.md com contagem correcta e iteração 2`

## Não faz parte desta iteração (defer)

- Selector de cor multi-cor (fica para o futuro se algum produto tiver mais que uma cor).
- Testes E2E novos (as suites existentes têm de continuar a passar; o executor não escreve testes novos aqui).
- Middleware Cloudflare Access (documentado em ARQUITECTURA.md, implementado no /ciclo lancamento).
- Servir media via `images.marca.pt` (defer para /ciclo checkout).
- N+1 na listagem: aceitar por agora (5 produtos), resolver em ciclo dedicado quando catálogo crescer.

## Regras específicas para o executor

- Self-check obrigatório antes de entregar (o mesmo que na iteração 1).
- Após completar, correr **local**:
  - `pnpm --filter backoffice dev` — verificar arrancou em :3000
  - `pnpm --filter backoffice seed` — verificar corre sem erros e é idempotente
  - `curl -s "http://localhost:3000/api/produtos?limit=1"` — confirmar resposta pública sem `custo_cent`
  - `curl -s "http://localhost:3000/api/produtos?where[publicado][equals]=false"` — confirmar 0 docs
  - `curl -sf http://localhost:4321/loja` — confirmar 200
- Commits granulares (indicações acima), infinitivo PT-PT.
- Nunca `git add -A`. Nunca push.
