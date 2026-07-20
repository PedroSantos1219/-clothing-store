# Spec — /ciclo devops higiene (iteração 2)

**Data:** 2026-07-20
**Base:** `fa3768c` (fim da iteração 1)
**Motivação:** iteração 1 revelou dois bloqueios de build pré-existentes que impedem confirmar o critério "`pnpm --filter <app> build` passa". Fechar exclusivamente estes dois bloqueios.

## Escopo

### Bloco H — Consertar build da loja (lightningcss)

Ficheiro: `apps/loja/astro.config.mjs:33`

Actual: `cssMinify: 'lightningcss'` — mas `lightningcss` não está declarado no `package.json` da loja.

Escolha: **remover a opção `cssMinify`** e deixar o default do Vite (`esbuild`). Rationale: `lightningcss` era optimização marginal, e não vale adicionar uma dep nativa para 2 KB de CSS minificado a mais. Manter a config simples.

Alteração:
- Remover as linhas `build: { cssMinify: 'lightningcss' }` do `vite: { … }` em `astro.config.mjs`.
- Manter o resto do `vite` bloco intacto (`ssr.external`).

### Bloco I — Consertar build do backoffice (storage-local inexistente)

Ficheiro: `apps/backoffice/package.json`

Actual: `"@payloadcms/storage-local": "^3.20.0"` em `dependencies`. Este pacote **não existe no registry npm** (Payload 3 usa storage local por default sem plugin extra). Nunca é importado em `payload.config.ts`.

Alteração:
- Remover a linha `"@payloadcms/storage-local": "^3.20.0"` de `dependencies`.
- Correr `pnpm install --filter backoffice` para regenerar lockfile (agora vai passar).
- Correr `pnpm --filter backoffice build` para confirmar.

Se o build falhar por outra razão, reportar e parar. Não expandir escopo.

## Ficheiros que este ciclo NÃO toca

- Nada mais.

## Máximo de iterações

**1 iteração.** Se falhar, escalar para o Pedro decidir se abre novo ciclo.

## Commits

Um commit por bloco (H, I). Mensagens em PT-PT no infinitivo.

## Definição de pronto

- 2 commits criados.
- `pnpm --filter loja build` passa.
- `pnpm --filter backoffice build` passa.
