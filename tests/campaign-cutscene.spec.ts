import { test, expect } from '@playwright/test';

test('Campaign cutscene and interactive timeline flow', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(1000);

  // 1. Click MODO CAMPANHA (JOGO)
  const campaignBtn = page.locator('button', { hasText: 'MODO CAMPANHA' });
  await expect(campaignBtn).toBeVisible();
  await campaignBtn.click();
  await page.waitForTimeout(1200);

  // Take screenshot of Scene A (Praça)
  await page.screenshot({ path: '.playwright-cli/cutscene-scene-a.png' });

  // Click step buttons or next beat buttons
  for (let i = 0; i < 5; i++) {
    const nextBtn = page.locator('button', { hasText: 'Avançar Fala' });
    if (await nextBtn.isVisible()) {
      await nextBtn.click();
      await page.waitForTimeout(300);
    }
  }

  await page.screenshot({ path: '.playwright-cli/cutscene-scene-a-end.png' });

  // Go to Scene B
  const sceneBBtn = page.locator('button', { hasText: 'IR PARA A CASA DO TOAD' });
  if (await sceneBBtn.isVisible()) {
    await sceneBBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: '.playwright-cli/cutscene-scene-b.png' });

    // Click Tomar Banho
    const bathBtn = page.locator('button', { hasText: 'TOMAR BANHO' });
    if (await bathBtn.isVisible()) {
      await bathBtn.click();
      await page.waitForTimeout(3000);
      await page.screenshot({ path: '.playwright-cli/cutscene-scene-b-clean.png' });
    }

    // Go to Scene C
    const sceneCBtn = page.locator('button', { hasText: 'SUBIR NO CARRO' });
    if (await sceneCBtn.isVisible()) {
      await sceneCBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: '.playwright-cli/cutscene-scene-c.png' });
    }

    // Go to Scene D
    const sceneDBtn = page.locator('button', { hasText: 'ENTRAR NA RECEPÇÃO' });
    if (await sceneDBtn.isVisible()) {
      await sceneDBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: '.playwright-cli/cutscene-scene-d.png' });
    }

    // Pay tuition -> Scene E
    const payBtn = page.locator('button', { hasText: 'EFETUAR PAGAMENTO DA MATRÍCULA' });
    if (await payBtn.isVisible()) {
      await payBtn.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: '.playwright-cli/cutscene-scene-e-quiz.png' });
    }
  }
});
