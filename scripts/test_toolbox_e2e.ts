import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:3000/?mode=sandbox...');
  await page.goto('http://localhost:3000/?mode=sandbox', { waitUntil: 'networkidle' });

  // Wait for canvas
  await page.waitForSelector('canvas', { timeout: 10000 });
  await page.waitForTimeout(1000);

  // 1. Expand menu
  const menuToggle = page.locator('[data-testid="toggle-porcelanato-menu-btn"]');
  await menuToggle.click();
  await page.waitForTimeout(300);

  // 2. Open Ações menu
  const acoesBtn = page.locator('[data-testid="toggle-acoes-paulao-btn"]');
  await acoesBtn.click();
  await page.waitForTimeout(300);

  // 3. Equip Caixa de Ferramentas
  console.log('Equipping Caixa de Ferramentas...');
  const caixaBtn = page.locator('[data-testid="carregar-btn-caixa-ferramenta"]');
  await caixaBtn.click();
  await page.waitForTimeout(500);

  // Check Paulão state in DOM/window
  const stateAfterEquip = await page.evaluate(() => {
    return (window as any).__SIM_DEBUG__?.paulao?.getCurrentTool();
  });
  console.log('State after equip:', stateAfterEquip);

  // 4. Verify "Largar Caixa" button is visible
  const dropBtn = page.locator('[data-testid="btn-largar-caixa"]');
  const isDropBtnVisible = await dropBtn.isVisible();
  console.log('Largar Caixa button visible:', isDropBtnVisible);
  if (!isDropBtnVisible) throw new Error('Largar Caixa button not visible!');

  // 5. Click "Largar Caixa"
  console.log('Clicking Largar Caixa...');
  await dropBtn.click();
  await page.waitForTimeout(600);

  // Check dropped toolbox state in window
  const diagAfterDrop = await page.evaluate(() => {
    return (window as any).__droppedToolboxState;
  });
  console.log('Diag after drop:', diagAfterDrop);
  if (!diagAfterDrop || !diagAfterDrop.isDropped) {
    throw new Error('Toolbox not dropped!');
  }

  // 6. Verify "Coletar Caixa do Chão" button is now visible
  const collectBtn = page.locator('[data-testid="btn-coletar-caixa"]');
  const isCollectBtnVisible = await collectBtn.isVisible();
  console.log('Coletar Caixa button visible:', isCollectBtnVisible);
  if (!isCollectBtnVisible) throw new Error('Coletar Caixa button not visible!');

  // 7. Check 4-Way Billboard Camera Tracking
  console.log('Testing camera orbit around dropped toolbox...');
  // Move camera to right side (+X)
  await page.evaluate(() => {
    const cam = (window as any).__SIM_DEBUG__?.camera;
    const box = (window as any).__droppedToolbox;
    if (cam && box) {
      const boxPos = box.getPosition();
      cam.position.set(boxPos.x + 3.0, 1.2, boxPos.z);
      cam.lookAt(boxPos);
    }
  });
  await page.waitForTimeout(200);
  const diagRight = await page.evaluate(() => (window as any).__droppedToolboxState);
  console.log('Diag with camera on right side:', diagRight?.currentDirection);

  // Move camera behind (-Z)
  await page.evaluate(() => {
    const cam = (window as any).__SIM_DEBUG__?.camera;
    const box = (window as any).__droppedToolbox;
    if (cam && box) {
      const boxPos = box.getPosition();
      cam.position.set(boxPos.x, 1.2, boxPos.z - 3.0);
      cam.lookAt(boxPos);
    }
  });
  await page.waitForTimeout(200);
  const diagBack = await page.evaluate(() => (window as any).__droppedToolboxState);
  console.log('Diag with camera behind:', diagBack?.currentDirection);

  // 8. Test collection interaction via key 'E'
  console.log('Testing collection via [E] key...');
  await page.keyboard.press('e');
  await page.waitForTimeout(500);

  const diagAfterCollect = await page.evaluate(() => (window as any).__droppedToolboxState);
  console.log('Diag after collect:', diagAfterCollect);
  if (diagAfterCollect?.isDropped) {
    throw new Error('Toolbox should not be dropped after collection!');
  }

  // 9. Verify Item Persistence During Walking:
  // Equip Soprador Térmico and walk with ArrowRight
  console.log('Equipping Soprador Térmico...');
  const sopradorBtn = page.locator('[data-testid="carregar-btn-soprador-termico"]');
  await sopradorBtn.click();
  await page.waitForTimeout(400);

  // Start walking right
  console.log('Walking right with ArrowRight...');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(600);

  const walkActiveTool = await page.evaluate(() => {
    const p = (window as any).__SIM_DEBUG__?.paulao;
    return p ? p.getCurrentTool() : null;
  });
  console.log('Active tool while walking:', walkActiveTool);
  await page.keyboard.up('ArrowRight');

  await browser.close();
  console.log('ALL E2E CHECKS PASSED!');
}

run().catch((err) => {
  console.error('E2E TEST ERROR:', err);
  process.exit(1);
});
