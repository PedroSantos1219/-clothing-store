import { test, expect } from '@playwright/test';

const CARTAO_SUCESSO = '4242 4242 4242 4242';
const CARTAO_3DS = '4000 0027 6000 3184';
const CARTAO_RECUSADO = '4000 0000 0000 9995';

test.describe('Checkout Stripe', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /aceitar cookies/i }).click().catch(() => {});
  });

  test('compra bem sucedida com cartão simples', async ({ page }) => {
    await page.goto('/produtos/exemplo');
    await page.getByRole('button', { name: /adicionar ao carrinho/i }).click();
    await page.goto('/checkout');

    await page.getByLabel(/nome/i).fill('Pedro Teste');
    await page.getByLabel(/email/i).fill('teste@example.pt');
    await page.getByLabel(/morada/i).fill('Rua da Igreja 1');
    await page.getByLabel(/código postal/i).fill('2870-100');
    await page.getByLabel(/localidade/i).fill('Montijo');

    const stripeFrame = page.frameLocator('iframe[name^="__privateStripeFrame"]').first();
    await stripeFrame.getByPlaceholder(/número do cartão|card number/i).fill(CARTAO_SUCESSO);
    await stripeFrame.getByPlaceholder(/validade|MM \/ YY/i).fill('12 / 34');
    await stripeFrame.getByPlaceholder(/CVC|código/i).fill('123');

    await page.getByRole('button', { name: /pagar|finalizar/i }).click();

    await expect(page).toHaveURL(/\/(sucesso|obrigado|confirmacao)/, { timeout: 15_000 });
    await expect(page.getByText(/número da encomenda|order number/i)).toBeVisible();
    await expect(page.getByText(/factura|invoice/i)).toBeVisible();
  });

  test('compra com 3DS mostra modal de autenticação', async ({ page }) => {
    await page.goto('/produtos/exemplo');
    await page.getByRole('button', { name: /adicionar ao carrinho/i }).click();
    await page.goto('/checkout');

    await page.getByLabel(/email/i).fill('teste@example.pt');
    await page.getByLabel(/nome/i).fill('Pedro Teste');
    await page.getByLabel(/morada/i).fill('Rua da Igreja 1');
    await page.getByLabel(/código postal/i).fill('2870-100');
    await page.getByLabel(/localidade/i).fill('Montijo');

    const stripeFrame = page.frameLocator('iframe[name^="__privateStripeFrame"]').first();
    await stripeFrame.getByPlaceholder(/número do cartão/i).fill(CARTAO_3DS);
    await stripeFrame.getByPlaceholder(/validade/i).fill('12 / 34');
    await stripeFrame.getByPlaceholder(/CVC/i).fill('123');

    await page.getByRole('button', { name: /pagar/i }).click();

    const modal3ds = page.frameLocator('iframe[name*="stripe-challenge"]');
    await expect(modal3ds.getByRole('button', { name: /complete authentication/i }))
      .toBeVisible({ timeout: 10_000 });
    await modal3ds.getByRole('button', { name: /complete authentication/i }).click();

    await expect(page).toHaveURL(/\/(sucesso|obrigado|confirmacao)/, { timeout: 20_000 });
  });

  test('recusa mostra mensagem útil sem expor detalhes internos', async ({ page }) => {
    await page.goto('/produtos/exemplo');
    await page.getByRole('button', { name: /adicionar ao carrinho/i }).click();
    await page.goto('/checkout');

    await page.getByLabel(/email/i).fill('teste@example.pt');
    await page.getByLabel(/nome/i).fill('Pedro Teste');
    await page.getByLabel(/morada/i).fill('Rua da Igreja 1');
    await page.getByLabel(/código postal/i).fill('2870-100');
    await page.getByLabel(/localidade/i).fill('Montijo');

    const stripeFrame = page.frameLocator('iframe[name^="__privateStripeFrame"]').first();
    await stripeFrame.getByPlaceholder(/número do cartão/i).fill(CARTAO_RECUSADO);
    await stripeFrame.getByPlaceholder(/validade/i).fill('12 / 34');
    await stripeFrame.getByPlaceholder(/CVC/i).fill('123');

    await page.getByRole('button', { name: /pagar/i }).click();

    const erro = page.getByRole('alert');
    await expect(erro).toBeVisible({ timeout: 10_000 });
    await expect(erro).toContainText(/recusad|fundos|tenta outr/i);
    await expect(erro).not.toContainText(/stack|Error:|undefined|null/i);
    await expect(page).not.toHaveURL(/\/(sucesso|obrigado|confirmacao)/);
  });
});
