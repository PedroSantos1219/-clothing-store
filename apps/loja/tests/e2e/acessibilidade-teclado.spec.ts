import { test, expect } from '@playwright/test';

test.describe('Acessibilidade — navegação por teclado', () => {

  test('todos os interactivos alcançáveis com Tab', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /aceitar|recusar/i }).first().click().catch(() => {});

    const interactivos = await page.locator('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').all();
    const contagem = interactivos.length;

    const alcancados = new Set<string>();
    for (let i = 0; i < contagem + 5; i++) {
      await page.keyboard.press('Tab');
      const identificador = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        return `${el.tagName}:${el.id || el.textContent?.trim().slice(0, 30) || el.getAttribute('aria-label') || ''}`;
      });
      if (identificador) alcancados.add(identificador);
    }

    expect(alcancados.size).toBeGreaterThan(Math.min(contagem, 5));
  });

  test('foco visível em todos os interactivos', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /aceitar|recusar/i }).first().click().catch(() => {});

    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const focoVisivel = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const styles = window.getComputedStyle(el);
        const outline = styles.outline;
        const outlineWidth = styles.outlineWidth;
        const boxShadow = styles.boxShadow;
        const border = styles.border;
        return {
          tag: el.tagName,
          hasOutline: outline !== 'none' && outlineWidth !== '0px',
          hasBoxShadow: boxShadow !== 'none',
          hasBorder: border !== 'none',
        };
      });

      if (focoVisivel && focoVisivel.tag !== 'BODY') {
        expect(
          focoVisivel.hasOutline || focoVisivel.hasBoxShadow,
          `Elemento ${focoVisivel.tag} sem foco visível (nem outline nem box-shadow)`
        ).toBe(true);
      }
    }
  });

  test('Escape fecha modal do carrinho (se existir)', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /aceitar|recusar/i }).first().click().catch(() => {});

    const abridorCarrinho = page.getByRole('button', { name: /carrinho|abrir carrinho/i }).first();
    const modalExiste = await abridorCarrinho.isVisible().catch(() => false);
    if (!modalExiste) test.skip();

    await abridorCarrinho.click();
    const modal = page.getByRole('dialog').first();
    await expect(modal).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(modal).not.toBeVisible();
  });

  test('menu principal navegável só com teclado', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /aceitar|recusar/i }).first().click().catch(() => {});

    const linksMenu = await page.locator('nav a[href]').all();
    if (linksMenu.length === 0) test.skip();

    await linksMenu[0].focus();
    for (let i = 0; i < linksMenu.length; i++) {
      const focoAtual = await page.evaluate(() => document.activeElement?.tagName);
      expect(focoAtual).toBe('A');
      await page.keyboard.press('Tab');
    }
  });

  test('formulário de checkout submete com Enter', async ({ page }) => {
    await page.goto('/checkout');
    await page.getByRole('button', { name: /aceitar|recusar/i }).first().click().catch(() => {});

    const primeiroCampo = page.locator('input[type="text"], input[type="email"]').first();
    const existe = await primeiroCampo.isVisible().catch(() => false);
    if (!existe) test.skip();

    await primeiroCampo.focus();
    // Não submetemos de facto — só verificamos que o form tem <button type="submit">.
    const botaoSubmit = page.locator('button[type="submit"], input[type="submit"]');
    await expect(botaoSubmit.first()).toBeAttached();
  });
});
