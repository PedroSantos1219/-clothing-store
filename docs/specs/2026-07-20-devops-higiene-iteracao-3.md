# Spec — /ciclo devops higiene (iteração 3)

**Data:** 2026-07-20
**Base:** `83458c7` (fim da iteração 2)
**Motivação:** iteração 2 fechou o build da loja mas o build do backoffice continua a falhar com `Cannot find module 'libsql'`.

## Diagnóstico

`payload.config.ts:3` importa estaticamente `sqliteAdapter` de `@payloadcms/db-sqlite`. Esse adapter tem `libsql` como peer dependency. Next `next build` corre o passo "Collecting page data" que resolve todos os imports, mesmo os que só correm quando `DATABASE_URL` está indefinido. Como `libsql` não está declarado explicitamente, o build parte.

## Escopo

### Bloco J — Adicionar libsql como dependency directa do backoffice

Ficheiro: `apps/backoffice/package.json`

Adicionar em `dependencies`:
```
"libsql": "^0.4.7"
```

A versão 0.4.7 é a que já está no lockfile como transitiva. Correr `pnpm install --filter backoffice` para actualizar lockfile (o entry passa de "resolvido via transitiva" para "declarado em dependencies", sem re-resolução).

Correr `pnpm --filter backoffice build` para confirmar.

## Ficheiros que este ciclo NÃO toca

- Nada mais.

## Máximo de iterações

**1 iteração.**

## Commits

Um commit (J). Mensagem em PT-PT no infinitivo.

## Definição de pronto

- `pnpm --filter backoffice build` passa.
