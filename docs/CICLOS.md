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

## 2026-07-17 07:00 — /ciclo catalogo (em curso, iteração 1)

- Direcção criativa: **C — Payload SQLite + storage local + barra sticky mobile**
  - Alternativas: A (content collections Aesop-editorial), B (Docker+Postgres+MinIO)
  - Heurística que decidiu: **#6 (bias para acção — recomendação do criativo) + #3 (pragmatismo — evita fricção Docker no Windows) + #2 (blast radius contido — 5-6h com fidelidade real ao próximo ciclo)**
- Spec: `docs/specs/2026-07-17-catalogo.md`
- Executor: 6 commits (`a63a08e` → `80c06d2`), 10 ficheiros
- CSO: **BLOQUEIA** (1) — `access.read: () => true` em Produtos/Variantes/Imagens expõe drafts + stock + SKUs
- Crítico (Sonnet, Fable sem créditos): **BLOQUEIA** (3) — cor invisível no selector (6 radios de tamanho para 2 cores × 3 tamanhos), `/api/carrinho` 404, script inline da barra sticky bloqueado por CSP
- QA: por lançar após iteração 2 (backoffice não sobe — falta Next 15 skeleton do Payload 3, escapada de scope do bootstrap)
- DevOps: pendente
- Decisão auto do arquitecto p/ finding do crítico ("1 cor por produto vs selector"): **Everlane path** — 1 cor por produto, coerente com spec original ("ficha honesta tipo Everlane") + nomes dos produtos já fixam cor
- Estado: iteração 2 em preparação — spec consolidada com todos os findings
