# Testes E2E — Playwright

Testes obrigatórios antes de cada deploy. Corridos automaticamente no CI (GitHub Actions) e disponíveis localmente.

## Correr localmente

```bash
# 1. Instalar Playwright (uma vez)
npm install -D @playwright/test
npx playwright install --with-deps chromium

# 2. Correr todos os testes (headless)
npx playwright test

# 3. Correr com UI (debug)
npx playwright test --ui

# 4. Correr só um ficheiro
npx playwright test tests/e2e/checkout-stripe.spec.ts

# 5. Correr num só viewport
npx playwright test --project=chromium-mobile-360
```

## Ficheiros

| Ficheiro | O que testa |
|---|---|
| `checkout-stripe.spec.ts` | Compra sucesso, 3DS, recusa. Cartões de teste Stripe. |
| `webhook-hmac.spec.ts` | Assinatura HMAC do webhook Stripe, idempotência, anti-replay. |
| `rgpd-consent.spec.ts` | Consentimento antes de tracking, Livro de Reclamações, política. |
| `acessibilidade-teclado.spec.ts` | Navegação Tab, foco visível, Escape em modais. |

## Variáveis de ambiente necessárias

Para os testes de webhook (`webhook-hmac.spec.ts`):
- `WEBHOOK_URL` — URL do endpoint (default: `http://localhost:4173/api/webhooks/stripe`).
- `STRIPE_WEBHOOK_SECRET` — segredo do webhook Stripe (usar `whsec_test_secret` em teste).

Definir num `.env.test` (não commitar) ou passar directo:
```bash
STRIPE_WEBHOOK_SECRET=whsec_xxx npx playwright test
```

## Adaptação por projecto

Estes testes assumem convenções do template:
- Botões: "Aceitar cookies", "Recusar", "Adicionar ao carrinho", "Pagar".
- URLs: `/checkout`, `/carrinho`, `/produtos/exemplo`, `/sucesso`.
- Campos: labels "nome", "email", "morada", "código postal", "localidade".

Se o teu projecto usa outras convenções, ajusta os selectors nos ficheiros. Mantém os testes — só muda o modo de os fazer passar.

## O que fazer quando um teste falha no CI

1. Ir ao "Actions" no GitHub → job "E2E" → download do artefacto `playwright-report`.
2. Abrir `index.html` do relatório.
3. Ver screenshot/trace do teste que falhou.
4. Se é bug real: `/ciclo` para corrigir.
5. Se é selector mudou (refactor UI legítimo): actualizar teste + `git commit -m "Actualizar selectors do teste X após refactor Y"`.

Nunca comentar um teste para o "resolver". Ou o teste é válido e o código está errado, ou o teste está desactualizado — em qualquer caso, alteração explícita.
