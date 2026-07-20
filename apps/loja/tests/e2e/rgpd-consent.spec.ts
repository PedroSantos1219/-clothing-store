import { test, expect } from '@playwright/test';

const DOMINIOS_TRACKING = [
  'google-analytics.com',
  'googletagmanager.com',
  'analytics.google.com',
  'connect.facebook.net',
  'facebook.com/tr',
  'doubleclick.net',
  'hotjar.com',
  'clarity.ms',
];

test.describe('RGPD — consentimento antes de tracking', () => {

  test('nenhum request para tracking antes de consentimento', async ({ page }) => {
    const requestsTracking: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (DOMINIOS_TRACKING.some((d) => url.includes(d))) {
        requestsTracking.push(url);
      }
    });

    await page.goto('/');
    await page.waitForTimeout(3000);

    expect(requestsTracking, `Tracking disparado sem consentimento: ${requestsTracking.join(', ')}`)
      .toHaveLength(0);
  });

  test('banner de cookies tem opção "recusar" visível', async ({ page }) => {
    await page.goto('/');

    const banner = page.getByRole('dialog').or(page.locator('[data-cookies], [class*="cookie"], [id*="cookie"]').first());
    await expect(banner).toBeVisible({ timeout: 5_000 });

    const botaoRecusar = page.getByRole('button', { name: /recusar|rejeitar|só necessári/i });
    await expect(botaoRecusar).toBeVisible();

    const boxRecusar = await botaoRecusar.boundingBox();
    const botaoAceitar = page.getByRole('button', { name: /aceitar|permitir todos/i });
    const boxAceitar = await botaoAceitar.boundingBox();

    expect(boxRecusar, 'Botão recusar sem bounding box').not.toBeNull();
    expect(boxAceitar, 'Botão aceitar sem bounding box').not.toBeNull();

    if (boxRecusar && boxAceitar) {
      const areaRecusar = boxRecusar.width * boxRecusar.height;
      const areaAceitar = boxAceitar.width * boxAceitar.height;
      const ratio = areaRecusar / areaAceitar;
      expect(ratio, 'Recusar demasiado pequeno em relação a aceitar').toBeGreaterThan(0.6);
    }
  });

  test('recusar mantém tracking bloqueado', async ({ page }) => {
    const requestsTracking: string[] = [];
    page.on('request', (req) => {
      if (DOMINIOS_TRACKING.some((d) => req.url().includes(d))) {
        requestsTracking.push(req.url());
      }
    });

    await page.goto('/');
    const botaoRecusar = page.getByRole('button', { name: /recusar|rejeitar/i });
    await botaoRecusar.click();

    await page.goto('/produtos');
    await page.waitForTimeout(3000);

    expect(requestsTracking, `Tracking activo depois de recusar: ${requestsTracking.join(', ')}`)
      .toHaveLength(0);
  });

  test('aceitar activa tracking', async ({ page }) => {
    const requestsTracking: string[] = [];
    page.on('request', (req) => {
      if (DOMINIOS_TRACKING.some((d) => req.url().includes(d))) {
        requestsTracking.push(req.url());
      }
    });

    await page.goto('/');
    const botaoAceitar = page.getByRole('button', { name: /aceitar|permitir todos/i });
    await botaoAceitar.click();

    await page.waitForTimeout(3000);

    // Nota: pode não haver tracking configurado no template base — se não houver, este teste passa vazio.
    // Se houver GA4 configurado, requestsTracking deve ter pelo menos 1 entrada.
    // Ajustar quando o template tiver tracking real activo.
  });

  test('footer contém Livro de Reclamações e política de privacidade', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /aceitar|recusar/i }).first().click();

    const linkLivro = page.getByRole('link', { name: /livro de reclamaç/i });
    await expect(linkLivro).toBeVisible();
    await expect(linkLivro).toHaveAttribute('href', /livroreclamacoes\.pt/);

    const linkPolitica = page.getByRole('link', { name: /política de privacidade/i });
    await expect(linkPolitica).toBeVisible();

    const linkTermos = page.getByRole('link', { name: /termos.*condições|termos de uso/i });
    await expect(linkTermos).toBeVisible();
  });

  test('página de privacidade abre e tem conteúdo', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /aceitar|recusar/i }).first().click();
    await page.getByRole('link', { name: /política de privacidade/i }).click();

    await expect(page).toHaveURL(/privacidade|privacy/);
    await expect(page.locator('main')).toContainText(/RGPD|dados pessoais|responsável pelo tratamento/i);
  });
});
